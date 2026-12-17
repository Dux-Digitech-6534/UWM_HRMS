"""HR Dashboard backend (page: hr-dashboard).

Everything the dashboard needs that no existing UWM HRMS endpoint already provides:
  get_overview            birthdays (today + upcoming), upcoming holidays, branch list, attention items
  get_holiday_recipients  how many people a holiday notice would reach
  send_wishes             email a birthday wish (each person) or a holiday notice (a branch or everyone)
  mark_notifications_read the logged-in HR user's own unread notifications

The approvals themselves are NOT re-implemented: the page calls the existing, permission-checked
endpoints (get_pending_leaves / approve_leave / reject_leave, decide_regularization, decide_on_duty,
decide_late_early, decide_leave_cancellation, decide_face_approval ...), so every approval rule stays
exactly as it is in the mobile app.
"""
import base64
import re

import frappe
from frappe import _
from frappe.utils import add_days, cint, date_diff, escape_html, getdate, nowdate, strip_html

# A date of birth of 01-Jan is used as a default in the employee records (142 people on 5-Dec-2026),
# so it is not treated as a real birthday.
PLACEHOLDER_MD = (1, 1)
MAX_BIRTHDAY_RECIPIENTS = 60
MAX_HOLIDAY_RECIPIENTS = 2000
BATCH = 40
MAX_IMAGE_BYTES = 6 * 1024 * 1024
IMAGE_TYPES = {"png": "png", "jpeg": "jpg", "jpg": "jpg", "webp": "webp"}


def _api():
	from uwm_hrms_mobile import api
	return api


def _require():
	api = _api()
	api._require_login()
	user = frappe.session.user
	if user == "Administrator" or "System Manager" in frappe.get_roles(user) or api._can_access_admin(user):
		return
	frappe.throw(_("Permission denied"), frappe.PermissionError)


def _email(row):
	for k in ("prefered_email", "company_email", "personal_email"):
		v = (row.get(k) or "").strip()
		if v and "@" in v and " " not in v:
			return v
	# fallback: the employee's HRMS login, which is their own email address. Test accounts are skipped.
	v = (row.get("user_id") or "").strip()
	if v and "@" in v and " " not in v and not _TEST_LOGIN.match(v):
		return v
	return ""


_TEST_LOGIN = re.compile(r"^(trial|test|demo|noreply|no-reply|admin|administrator)\d*@", re.I)


def _mobile(row):
	d = re.sub(r"\D", "", row.get("cell_number") or "")
	if len(d) == 10:
		return "91" + d
	if len(d) == 11 and d.startswith("0"):
		return "91" + d[1:]
	if len(d) == 12 and d.startswith("91"):
		return d
	return ""


def _person(row):
	return {
		"id": row["name"],
		"name": row.get("employee_name") or row["name"],
		"designation": row.get("designation") or "",
		"branch": row.get("branch") or "",
		"company": row.get("company") or "",
		"email": _email(row),
		"mobile": _mobile(row),
	}


def _birthday_in_year(dob, year):
	try:
		return dob.replace(year=year)
	except ValueError:  # 29 Feb in a non-leap year
		return dob.replace(year=year, day=28)


_EMP_FIELDS = "name, employee_name, designation, branch, company, date_of_birth, cell_number, prefered_email, company_email, personal_email, user_id"


def _birthdays(today):
	rows = frappe.db.sql(
		"select {0} from `tabEmployee` where status = 'Active' and date_of_birth is not null".format(_EMP_FIELDS),
		as_dict=True,
	)
	now, upcoming, placeholder = [], [], 0
	for r in rows:
		dob = r["date_of_birth"]
		if (dob.month, dob.day) == PLACEHOLDER_MD:
			placeholder += 1
			continue
		nxt = _birthday_in_year(dob, today.year)
		if nxt < today:
			nxt = _birthday_in_year(dob, today.year + 1)
		gap = date_diff(nxt, today)
		if gap == 0:
			now.append(_person(r))
		elif gap <= 14:
			p = _person(r)
			p["on"] = str(nxt)
			p["in_days"] = gap
			upcoming.append(p)
	now.sort(key=lambda p: p["name"].lower())
	upcoming.sort(key=lambda p: (p["in_days"], p["name"].lower()))
	return now, upcoming, placeholder


def _holidays(today):
	seen = {}
	lists = {frappe.db.get_value("Company", c, "default_holiday_list")
	         for c in frappe.get_all("Company", pluck="name")} - {None}
	for hl in lists:
		for h in frappe.get_all(
			"Holiday", filters={"parent": hl, "weekly_off": 0, "holiday_date": [">=", today]},
			fields=["holiday_date", "description"], order_by="holiday_date asc", limit_page_length=20,
		):
			seen[str(h.holiday_date)] = strip_html(h.description or "").strip() or "Holiday"
	if frappe.db.exists("DocType", "UWM National Holiday"):
		for h in frappe.get_all(
			"UWM National Holiday", filters={"is_active": 1, "holiday_date": [">=", today]},
			fields=["holiday_date", "description"], order_by="holiday_date asc", limit_page_length=20,
		):
			seen.setdefault(str(h.holiday_date), strip_html(h.description or "").strip() or "Holiday")
	out = []
	# a multi-day holiday (e.g. Diwali 9-11 Nov) is shown once, from its first day
	prev = None
	for d in sorted(seen):
		name = seen[d]
		if prev and prev[1] == name and date_diff(d, prev[0]) == 1:
			prev = (d, name)
			continue
		prev = (d, name)
		out.append({"date": d, "name": name, "in_days": date_diff(d, today)})
	last = max((h["holiday_date"] for hl in lists for h in frappe.get_all(
		"Holiday", filters={"parent": hl}, fields=["holiday_date"])), default=None)
	return out[:8], str(last) if last else ""


def _branches():
	rows = frappe.db.sql(
		"""select ifnull(nullif(branch, ''), '') b, count(*) n,
		   sum(coalesce(nullif(prefered_email, ''), nullif(company_email, ''), nullif(personal_email, '')) is not null) mails
		   from `tabEmployee` where status = 'Active' group by b order by n desc""", as_dict=True)
	return [{"name": r.b, "employees": cint(r.n), "emails": cint(r.mails)} for r in rows if r.b]


def _modules():
	"""The HRMS cards of the Dux Portal (Portal Section 'HRMS'), so this dashboard always matches the portal."""
	if not frappe.db.exists("DocType", "Portal Link"):
		return []
	sections = frappe.get_all("Portal Section", filters={"section_name": "HRMS", "is_active": 1}, pluck="name")
	if not sections:
		return []
	rows = frappe.get_all(
		"Portal Link", filters={"section": ["in", sections], "is_active": 1},
		fields=["title", "description", "url"], order_by="sort_order asc, title asc", limit_page_length=100)
	return [{"title": (r.title or "").strip(), "description": strip_html(r.description or "").strip().strip("“”\""),
	         "url": (r.url or "").strip()} for r in rows if r.url]


def _unread(employee):
	if not employee or not frappe.db.exists("DocType", "UWM HRMS Notification"):
		return []
	return frappe.get_all(
		"UWM HRMS Notification", filters={"employee": employee, "is_read": 0},
		fields=["name", "title", "message", "creation", "notification_type"],
		order_by="creation desc", limit_page_length=8, ignore_permissions=True)


@frappe.whitelist()
def get_overview():
	_require()
	api = _api()
	today = getdate(nowdate())
	now, upcoming, placeholder = _birthdays(today)
	holidays, list_ends = _holidays(today)

	emp = None
	try:
		emp = api._get_employee_for_user()
	except Exception:
		emp = None
	alerts = []
	if frappe.db.exists("DocType", "UWM Attendance Regularization"):
		for r in frappe.db.sql(
			"select issue_type, count(*) n from `tabUWM Attendance Regularization` where status = 'Pending' group by issue_type",
			as_dict=True):
			alerts.append({"tone": "pending", "icon": "alert", "go": "Regularization",
			               "title": "{0}: {1} pending".format(r.issue_type or "Regularization", r.n),
			               "sub": "Waiting for a decision"})
	n_cancel = frappe.db.count("Leave Application", {"jew_cancel_status": api.CANCEL_REQUEST_STATUSES["pending_hr"]}) \
		+ frappe.db.count("UWM Late Early Application", {"jew_cancel_status": api.CANCEL_REQUEST_STATUSES["pending_hr"]})
	if n_cancel:
		alerts.append({"tone": "mut", "icon": "cancel", "go": "Cancellation",
		               "title": "Cancellation requests: {0}".format(n_cancel), "sub": "Waiting for HR approval"})
	n_face = frappe.db.count("UWM Employee Face", {"approval_status": "Pending Approval"})
	if n_face:
		alerts.append({"tone": "iris", "icon": "face", "go": "Face",
		               "title": "Face approvals pending: {0}".format(n_face), "sub": "Waiting for the approver"})
	unread = _unread(emp.name if emp else None)
	for n in unread:
		alerts.append({"tone": "iris", "icon": "bell", "title": n.title or "Notification",
		               "sub": strip_html(n.message or "")[:140], "id": n.name})

	return {
		"me": frappe.utils.get_fullname(frappe.session.user),
		"today": str(today),
		"birthdays": now,
		"upcoming_birthdays": upcoming[:12],
		"placeholder_dobs": placeholder,
		"holidays": holidays,
		"holiday_list_ends": list_ends,
		"branches": _branches(),
		"alerts": alerts,
		"unread_ids": [n.name for n in unread],
		"modules": _modules(),
		"whatsapp_group_url": api._whatsapp_group_url() or "",
	}


def _holiday_people(branch=None):
	filters = {"status": "Active"}
	if branch:
		filters["branch"] = branch
	rows = frappe.get_all("Employee", filters=filters, fields=_EMP_FIELDS.split(", "), limit_page_length=0)
	return [p for p in (_person(r) for r in rows) if p["email"]]


@frappe.whitelist()
def get_holiday_recipients(branch=None):
	_require()
	return {"count": len(_holiday_people(branch or None))}


def _decode_image(data_url):
	if not data_url:
		return None
	m = re.match(r"^data:image/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$", data_url or "")
	if not m:
		frappe.throw(_("The image must be a PNG, JPEG or WebP file."))
	raw = base64.b64decode(m.group(2))
	if len(raw) > MAX_IMAGE_BYTES:
		frappe.throw(_("The image is larger than 6 MB."))
	return {"filename": "greeting.{0}".format(IMAGE_TYPES[m.group(1)]), "filecontent": raw}


def _html(message, image):
	"""Email body: coloured top rule, the message, the optional card image, then a signature block."""
	body = escape_html(message or "").replace("\n", "<br>")
	img = '<p style="margin:18px 0 0"><img src="cid:{0}" alt="" style="max-width:100%;height:auto;border-radius:10px"></p>'.format(
		image["filename"]) if image else ""
	return (
		'<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#1a2030;max-width:560px;'
		'border:1px solid #e3e7ee;border-top:4px solid #5b4bdb;border-radius:10px;padding:20px 24px">'
		'<p style="margin:0">{0}</p>{1}'
		'<p style="margin:24px 0 0;padding-top:14px;border-top:1px solid #e3e7ee;color:#64707a;font-size:13px">'
		'With best wishes,<br><b style="color:#1a2030">HR Team</b></p></div>'
	).format(body, img)


def _sender():
	try:
		return _api()._hrms_sender_email()
	except Exception:
		return None


@frappe.whitelist()
def send_wishes(kind=None, subject=None, message=None, items=None, branch=None, image=None, dry_run=0):
	"""kind = 'birthday': items = [{"id": <employee>, "image": <optional per-person data URL>}], one email per person,
	{name} in the message is replaced by the person's first name. Only people whose birthday is today can be sent.
	kind = 'holiday': one notice to every active employee who has an email (optionally one branch), sent as BCC batches.
	dry_run=1 only counts. Returns {"sent": n, "skipped_no_email": n}."""
	_require()
	dry_run = cint(dry_run)
	subject = (subject or "").strip()
	message = (message or "").strip()
	if kind not in ("birthday", "holiday"):
		frappe.throw(_("Unknown message type."))
	if not dry_run and (not subject or not message):
		frappe.throw(_("Please write a subject and a message first."))
	shared_image = _decode_image(image)
	sender = _sender()
	sent = skipped = 0

	if kind == "birthday":
		if isinstance(items, str):
			items = frappe.parse_json(items)
		items = items or []
		if len(items) > MAX_BIRTHDAY_RECIPIENTS:
			frappe.throw(_("Please select at most {0} people at a time.").format(MAX_BIRTHDAY_RECIPIENTS))
		today_people = {p["id"]: p for p in _birthdays(getdate(nowdate()))[0]}
		for it in items:
			p = today_people.get(it.get("id"))
			if not p:
				frappe.throw(_("{0} does not have a birthday today.").format(it.get("id")))
			if not p["email"]:
				skipped += 1
				continue
			if dry_run:
				sent += 1
				continue
			img = _decode_image(it.get("image")) or shared_image
			first = (p["name"].split() or [p["name"]])[0]
			frappe.sendmail(
				recipients=[p["email"]], subject=subject.replace("{name}", first),
				message=_html(message.replace("{name}", first), img), sender=sender,
				inline_images=[img] if img else None, delayed=True,
				reference_doctype="Employee", reference_name=p["id"])
			sent += 1
	else:
		people = _holiday_people(branch or None)
		if len(people) > MAX_HOLIDAY_RECIPIENTS:
			frappe.throw(_("Too many recipients."))
		sent = len(people)
		if not dry_run and people:
			to = sender or frappe.db.get_value("User", frappe.session.user, "email") or "noreply@invalid"
			for i in range(0, len(people), BATCH):
				chunk = [p["email"] for p in people[i:i + BATCH]]
				frappe.sendmail(recipients=[to], bcc=chunk, subject=subject, message=_html(message, shared_image),
				                sender=sender, inline_images=[shared_image] if shared_image else None, delayed=True)

	if not dry_run and sent:
		frappe.get_doc({
			"doctype": "Comment", "comment_type": "Info", "reference_doctype": "User",
			"reference_name": frappe.session.user,
			"content": "HR Dashboard: {0} email '{1}' queued to {2} people{3}.".format(
				kind, escape_html(subject), sent, " (branch {0})".format(escape_html(branch)) if branch else ""),
		}).insert(ignore_permissions=True)
	return {"sent": sent, "skipped_no_email": skipped, "dry_run": dry_run}


@frappe.whitelist()
def get_waiting_requests():
	"""Every leave, late/early and On Duty request that is at the HR (final) stage, with the person it is waiting for. The approval endpoints only list
	what the logged-in user can decide (the app's rule: Department Head, then MD, then HR), so the dashboard adds these
	as view-only rows. Nothing here lets anyone approve out of turn."""
	_require()
	api = _api()
	# only the HR stage: leave waiting for HR, late/early waiting for HR, On Duty at its final stage
	pend = [api.APPROVAL_STATUSES[k] for k in ("pending_hr", "pending_admin")]
	emps = {}

	def emp(eid):
		if eid not in emps:
			emps[eid] = frappe.get_doc("Employee", eid) if frappe.db.exists("Employee", eid) else None
		return emps[eid]

	leaves = frappe.get_all(
		"Leave Application", filters={"uwm_hrms_approval_status": ["in", pend], "docstatus": 0},
		fields=["name", "employee", "employee_name", "leave_type", "from_date", "to_date", "total_leave_days", "half_day",
		        "status", "docstatus", "uwm_hrms_approval_status", "creation"],
		order_by="from_date asc", limit_page_length=200, ignore_permissions=True)
	for r in leaves:
		e = emp(r.employee)
		r["waiting_for"] = api._pending_with_text("Leave Application", r, e) if e else ""
	late = frappe.get_all(
		"UWM Late Early Application", filters={"status": "Pending HR"},
		fields=["name", "employee", "employee_name", "application_type", "application_date", "expected_time", "status", "creation"],
		order_by="application_date asc", limit_page_length=200, ignore_permissions=True)
	for r in late:
		e = emp(r.employee)
		r["waiting_for"] = api._pending_with_text("UWM Late Early Application", r, e) if e else ""
	duty = frappe.get_all(
		"Attendance Request", filters={"docstatus": 0, "jew_od_status": "Pending"},
		fields=["name", "employee", "employee_name", "from_date", "to_date", "explanation", "docstatus", "jew_od_status", "creation"],
		order_by="from_date asc", limit_page_length=200, ignore_permissions=True)
	for r in duty:
		e = emp(r.employee)
		r["waiting_for"] = api._pending_with_text("Attendance Request", r, e) if e else ""
	return {"leaves": leaves, "late_early": late, "on_duty": duty}


# topic -> (DocType, kind used by the app's own WhatsApp text builder)
_REQUEST_KINDS = {
	"leave": ("Leave Application", None),
	"late": ("UWM Late Early Application", "late_early"),
	"early": ("UWM Late Early Application", "late_early"),
	"onduty": ("Attendance Request", "on_duty"),
	"regular": ("UWM Attendance Regularization", "regularization"),
}


def _dmy(d):
	return getdate(d).strftime("%d/%m/%Y") if d else ""


@frappe.whitelist()
def get_recent_requests(kind=None):
	"""The latest requests of one kind (any employee), so HR can post one in the WhatsApp group in the exact
	format the app uses. Cancelled leave / late-early are left out."""
	_require()
	if kind not in _REQUEST_KINDS:
		frappe.throw(_("Unknown request type."))
	doctype = _REQUEST_KINDS[kind][0]
	if kind == "leave":
		rows = frappe.get_all(doctype, filters={"docstatus": ["<", 2]},
			fields=["name", "employee", "employee_name", "leave_type", "from_date", "to_date", "total_leave_days", "half_day", "status", "creation"],
			order_by="creation desc", limit_page_length=10, ignore_permissions=True)
		for r in rows:
			span = _dmy(r.from_date) + (" to " + _dmy(r.to_date) if r.to_date != r.from_date else "")
			r["summary"] = "{0}, {1}{2}".format(r.leave_type, span, " (half day)" if r.half_day else "")
	elif kind in ("late", "early"):
		rows = frappe.get_all(doctype, filters={"application_type": "Late Coming" if kind == "late" else "Early Going", "status": ["!=", "Cancelled"]},
			fields=["name", "employee", "employee_name", "application_date", "expected_time", "status", "creation"],
			order_by="creation desc", limit_page_length=10, ignore_permissions=True)
		for r in rows:
			r["summary"] = "{0}, expected {1}".format(_dmy(r.application_date), str(r.expected_time or "")[:5])
	elif kind == "onduty":
		rows = frappe.get_all(doctype, fields=["name", "employee", "employee_name", "from_date", "to_date", "jew_od_status as status", "creation"],
			order_by="creation desc", limit_page_length=10, ignore_permissions=True)
		for r in rows:
			r["summary"] = _dmy(r.from_date) + (" to " + _dmy(r.to_date) if r.to_date != r.from_date else "")
	else:
		rows = frappe.get_all(doctype, fields=["name", "employee", "attendance_date", "issue_type", "status", "creation"],
			order_by="creation desc", limit_page_length=10, ignore_permissions=True)
		names = {e.name: e.employee_name for e in frappe.get_all("Employee", filters={"name": ["in", [r.employee for r in rows] or ["-"]]}, fields=["name", "employee_name"])}
		for r in rows:
			r["employee_name"] = names.get(r.employee) or r.employee
			r["summary"] = "{0} on {1}".format(r.issue_type or "Regularization", _dmy(r.attendance_date))
	return {"items": [{"name": r.name, "employee_name": r.employee_name or r.employee, "summary": r.summary,
	                   "status": r.get("status") or "", "applied": str(r.creation)[:10]} for r in rows]}


@frappe.whitelist()
def get_request_message(kind=None, name=None):
	"""The WhatsApp group text of one request, built by the app's own function so the format is identical."""
	_require()
	if kind not in _REQUEST_KINDS:
		frappe.throw(_("Unknown request type."))
	doctype, app_kind = _REQUEST_KINDS[kind]
	if not name or not frappe.db.exists(doctype, name):
		frappe.throw(_("This request no longer exists."))
	api = _api()
	doc = frappe.get_doc(doctype, name)
	payload = api._leave_whatsapp_payload(doc) if kind == "leave" else api._request_whatsapp_payload(app_kind, doc)
	if not payload:
		frappe.throw(_("WhatsApp sharing is switched off."))
	return {"text": payload["text"], "employee_name": frappe.db.get_value("Employee", doc.employee, "employee_name") or doc.employee}


@frappe.whitelist()
def mark_notifications_read(ids=None):
	_require()
	if isinstance(ids, str):
		ids = frappe.parse_json(ids)
	emp = _api()._get_employee_for_user()
	if not emp:
		return {"updated": 0}
	n = 0
	for name in ids or []:
		if frappe.db.get_value("UWM HRMS Notification", name, "employee") == emp.name:
			frappe.db.set_value("UWM HRMS Notification", name, "is_read", 1)
			n += 1
	return {"updated": n}
