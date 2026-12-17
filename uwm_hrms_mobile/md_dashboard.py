"""MD Dashboard backend (page: md-dashboard).

What the Managing Director needs in one place:
  * the leave requests waiting at the MD stage, each with the Department Head who approved it first
    (name, time, remarks), the employee, dates, reason, leave balance and recent leave taken;
  * the requests that are still with a Department Head (so the MD can see what is coming);
  * what the MD approved recently.

Nothing about approving is re-implemented here: the page calls the existing, permission-checked
uwm_hrms_mobile.api.approve_leave / reject_leave, which apply the strict Dept Head -> MD -> HR rule
(only the UWM HRMS Owner can act on the MD stage). This module only READS.
"""
import frappe
from frappe import _
from frappe.utils import add_days, date_diff, flt, getdate, nowdate, strip_html

MAX_ROWS = 300


def _api():
	from uwm_hrms_mobile import api
	return api


def _require():
	"""MD (UWM HRMS Owner) and System Managers (to preview). Everyone else is refused."""
	_api()._require_login()
	user = frappe.session.user
	if user == "Administrator" or {"UWM HRMS Owner", "System Manager"} & set(frappe.get_roles(user)):
		return
	frappe.throw(_("Permission denied"), frappe.PermissionError)


def _dept(value):
	"""'Accounts - AIL' -> 'Accounts' (the company suffix is dropped, as the app does)."""
	d = str(value or "").strip()
	if " - " in d:
		head, tail = d.rsplit(" - ", 1)
		if len(tail) <= 8:
			return head
	return d


def _clean(text, limit=400):
	t = " ".join(strip_html(str(text or "")).split())
	return t if len(t) <= limit else t[: limit - 3].rstrip() + "..."


def _iso(value):
	return str(value) if value else ""


def _user_name(user):
	return _api()._user_display_name(user) if user else ""


def _employees(ids):
	if not ids:
		return {}
	rows = frappe.get_all(
		"Employee", filters={"name": ["in", list(ids)]}, limit_page_length=0,
		fields=["name", "employee_name", "designation", "department", "branch", "company",
		        "custom_dept_head_email", "custom_reports_direct_to_owner"])
	return {r.name: r for r in rows}


def _row(r, emp, api, can_act):
	"""One leave request in the shape the page draws."""
	emp = emp or frappe._dict()
	by = r.get("dept_head_approved_by")
	configured = (emp.get("custom_dept_head_email") or "").strip()
	days = 0.5 if r.get("half_day") else (flt(r.get("total_leave_days")) or (date_diff(r.to_date, r.from_date) + 1))
	balance = None
	try:
		from hrms.hr.doctype.leave_application.leave_application import get_leave_balance_on
		balance = get_leave_balance_on(r.employee, r.leave_type, r.from_date)
	except Exception:
		pass
	recent = None
	try:
		recent = api._recent_leave_days_count(r.employee, r.get("creation"), exclude_name=r.name)
	except Exception:
		pass
	return {
		"name": r.name,
		"employee": r.employee,
		"employee_name": r.get("employee_name") or emp.get("employee_name") or r.employee,
		"designation": emp.get("designation") or "",
		"department": _dept(emp.get("department")),
		"branch": emp.get("branch") or "",
		"company": emp.get("company") or "",
		"leave_type": r.get("leave_type") or "",
		"from_date": _iso(r.get("from_date")),
		"to_date": _iso(r.get("to_date")),
		"half_day": 1 if r.get("half_day") else 0,
		"days": days,
		"reason": _clean(r.get("description")),
		"applied_on": _iso(r.get("creation")),
		"status": r.get("uwm_hrms_approval_status") or "",
		# who approved first
		"dh_by": _user_name(by) if by else "",
		"dh_on": _iso(r.get("dept_head_approved_on")),
		"dh_remarks": _clean(r.get("dept_head_approval_remarks"), 300),
		"dh_configured": _user_name(configured) if configured else "",
		"direct": 0 if by else 1,
		"balance": balance,
		"recent_days": recent,
		"can_act": 1 if can_act else 0,
	}


@frappe.whitelist()
def get_md_overview():
	"""Everything the MD dashboard shows. {me, today, can_act, pending, with_dept_heads, recent}."""
	_require()
	api = _api()
	user = frappe.session.user
	st = api.APPROVAL_STATUSES
	is_md = bool(api._is_workflow_md(user))
	fields = ["name", "employee", "employee_name", "leave_type", "from_date", "to_date", "half_day", "total_leave_days",
	          "description", "creation", "uwm_hrms_approval_status", "dept_head_approved_by", "dept_head_approved_on",
	          "dept_head_approval_remarks", "owner_approved_by", "owner_approved_on"]

	md_rows = frappe.get_all(
		"Leave Application", filters={"docstatus": 0, "uwm_hrms_approval_status": st["pending_md"]}, fields=fields,
		order_by="from_date asc", limit_page_length=MAX_ROWS, ignore_permissions=True)
	dh_rows = frappe.get_all(
		"Leave Application", filters={"docstatus": 0, "uwm_hrms_approval_status": st["pending_dept_head"]}, fields=fields,
		order_by="from_date asc", limit_page_length=MAX_ROWS, ignore_permissions=True)
	recent_rows = frappe.get_all(
		"Leave Application", filters={"docstatus": ["<", 2], "owner_approved_on": [">=", add_days(nowdate(), -30)]}, fields=fields,
		order_by="owner_approved_on desc", limit_page_length=60, ignore_permissions=True)

	emps = _employees({r.employee for r in md_rows + dh_rows + recent_rows if r.get("employee")})

	pending = []
	for r in md_rows:
		# a sole approver (site config) decides such an employee's leave himself, so the MD cannot act on it
		acts = is_md and not api._sole_approver(r.employee, r.name)
		pending.append(_row(r, emps.get(r.employee), api, acts))

	with_dh = []
	for r in dh_rows:
		x = _row(r, emps.get(r.employee), api, False)
		x["waiting_for"] = x["dh_configured"] or "Department Head"
		with_dh.append(x)

	recent = []
	for r in recent_rows:
		x = _row(r, emps.get(r.employee), api, False)
		x["md_by"] = _user_name(r.get("owner_approved_by"))
		x["md_on"] = _iso(r.get("owner_approved_on"))
		recent.append(x)

	emp = None
	try:
		emp = api._get_current_employee()
	except Exception:
		pass
	return {
		"me": (emp.employee_name if emp else None) or _user_name(user),
		"today": nowdate(),
		"can_act": 1 if is_md else 0,
		"pending": pending,
		"with_dept_heads": with_dh,
		"recent": recent,
	}


# ----------------------------------------------------------------------------------------------------------------
# Insights (read only): attendance, leave this month, Department Head response time, rejections, punch audit, holidays
# ----------------------------------------------------------------------------------------------------------------
_PRESENT = ("Present", "Work From Home")


def _attendance(today):
	"""Today (live: punches + attendance + approved leave) and the last 14 days (processed attendance), plus by project."""
	# Labour (designation "Labour" or a "Labour ..." department) is never counted on the MD dashboard, at any site.
	labour = {r[0] for r in frappe.db.sql(
		"select name from `tabEmployee` where designation = 'Labour' or department like 'Labour%%'")}
	days = {}
	for d, s, c in frappe.db.sql(
		"select attendance_date, status, count(*) from `tabAttendance` where docstatus=1 and attendance_date between %s and %s "
		"and employee not in (select name from `tabEmployee` where designation = 'Labour' or department like 'Labour%%') "
		"group by attendance_date, status", (add_days(today, -13), today)):
		x = days.setdefault(str(d), {"present": 0, "half": 0, "leave": 0, "absent": 0})
		if s in _PRESENT:
			x["present"] += c
		elif s == "Half Day":
			x["half"] += c
		elif s == "On Leave":
			x["leave"] += c
		elif s == "Absent":
			x["absent"] += c

	att = {e: s for e, s in frappe.db.sql(
		"select employee, status from `tabAttendance` where docstatus=1 and attendance_date=%s", today) if e not in labour}
	punched = {r[0] for r in frappe.db.sql(
		"select distinct employee from `tabEmployee Checkin` where time >= %s and time < %s", (today, add_days(today, 1)))} - labour
	on_leave = {r[0] for r in frappe.db.sql(
		"select distinct employee from `tabLeave Application` where docstatus=1 and status='Approved' and from_date<=%s and to_date>=%s "
		"and ifnull(half_day,0)=0", (today, today))} - labour
	present, half, leave, absent = set(), set(), set(), set()
	for e, s in att.items():
		if s in _PRESENT:
			present.add(e)
		elif s == "Half Day":
			half.add(e)
		elif s == "On Leave":
			leave.add(e)
		elif s == "Absent":
			absent.add(e)
	for e in punched:
		if e not in att or att[e] in _PRESENT:
			present.add(e)
	for e in on_leave:
		if e not in present and e not in half:
			leave.add(e)
			absent.discard(e)
	days[today] = {"present": len(present), "half": len(half), "leave": len(leave), "absent": len(absent)}
	series = [dict(date=d, **days[d]) for d in sorted(days)]

	proj_name = {p.name: (p.project_name or p.name) for p in frappe.get_all(
		"Project", fields=["name", "project_name"], limit_page_length=0) if (p.project_name or "").strip().lower() != "test"}
	heads, emp_proj = {}, {}
	for e, p in frappe.db.sql("select name, custom_project from `tabEmployee` where status='Active' and ifnull(custom_project,'')!=''"):
		if p in proj_name and e not in labour:
			emp_proj[e] = p
			heads[p] = heads.get(p, 0) + 1
	by_project = []
	for p, n in heads.items():
		by_project.append({
			"project": proj_name[p], "people": n,
			"present": sum(1 for e in present if emp_proj.get(e) == p), "half": sum(1 for e in half if emp_proj.get(e) == p),
			"leave": sum(1 for e in leave if emp_proj.get(e) == p), "absent": sum(1 for e in absent if emp_proj.get(e) == p)})
	by_project.sort(key=lambda r: -r["people"])
	return {"today": days[today], "series": series, "by_project": by_project}


def _leave_month(today, api):
	st = api.APPROVAL_STATUSES
	m0 = str(today)[:8] + "01"
	open_ = {s: c for s, c in frappe.db.sql(
		"select uwm_hrms_approval_status, count(*) from `tabLeave Application` where docstatus=0 group by uwm_hrms_approval_status")}
	lwp = frappe.db.sql(
		"select ifnull(sum(total_leave_days),0) from `tabLeave Application` where leave_type='Leave Without Pay' and from_date>=%s "
		"and docstatus<2 and status not in ('Rejected','Cancelled')", m0)[0][0]
	types = [{"leave_type": t, "days": flt(d, 1), "count": c} for t, d, c in frappe.db.sql(
		"select leave_type, sum(total_leave_days), count(*) from `tabLeave Application` where docstatus=1 and status='Approved' "
		"and from_date>=%s and from_date<=%s group by leave_type order by sum(total_leave_days) desc", (m0, today))]
	top = [{"employee_name": n, "days": flt(d, 1), "count": c} for n, d, c in frappe.db.sql(
		"select employee_name, sum(total_leave_days), count(*) from `tabLeave Application` where docstatus=1 and status='Approved' "
		"and from_date>=%s group by employee order by sum(total_leave_days) desc limit 5", add_days(today, -90))]
	return {"with_dept_head": open_.get(st["pending_dept_head"], 0), "with_md": open_.get(st["pending_md"], 0),
	        "with_hr": open_.get(st["pending_hr"], 0) + open_.get(st["pending_admin"], 0),
	        "lwp_days": flt(lwp, 1), "by_type": types, "top": top, "month_label": getdate(today).strftime("%B %Y")}


def _dh_performance(today, api):
	st = api.APPROVAL_STATUSES
	since = add_days(today, -60)
	people = {}

	def p(user):
		k = str(user or "").strip().lower()
		if not k:
			return None
		return people.setdefault(k, {"user": k, "avg_hours": None, "decided": 0, "rejected": 0, "waiting": 0})

	for u, h, c in frappe.db.sql(
		"select dept_head_approved_by, avg(timestampdiff(hour, creation, dept_head_approved_on)), count(*) from `tabLeave Application` "
		"where dept_head_approved_on is not null and creation>=%s group by dept_head_approved_by", since):
		x = p(u)
		if x:
			x["avg_hours"], x["decided"] = round(flt(h)), c
	for u, c in frappe.db.sql(
		"select rejected_by, count(*) from `tabLeave Application` where uwm_hrms_approval_status=%s and creation>=%s group by rejected_by",
		(st["rejected_dept_head"], since)):
		x = p(u)
		if x:
			x["rejected"] = c
	for u, c in frappe.db.sql(
		"select e.custom_dept_head_email, count(*) from `tabLeave Application` l join `tabEmployee` e on e.name=l.employee "
		"where l.docstatus=0 and l.uwm_hrms_approval_status=%s group by e.custom_dept_head_email", st["pending_dept_head"]):
		x = p(u)
		if x:
			x["waiting"] = c
	out = list(people.values())
	for x in out:
		x["name"] = _user_name(x["user"])
	out.sort(key=lambda r: (-(r["decided"] + r["rejected"] + r["waiting"]), r["name"]))
	md = frappe.db.sql(
		"select avg(timestampdiff(hour, dept_head_approved_on, owner_approved_on)), count(*) from `tabLeave Application` "
		"where owner_approved_on is not null and dept_head_approved_on is not null and creation>=%s", add_days(today, -90))[0]
	return {"heads": out[:12], "md_avg_hours": round(flt(md[0])) if md[1] else None, "md_decided": md[1]}


def _rejected(today, api):
	st = api.APPROVAL_STATUSES
	rows = frappe.get_all(
		"Leave Application",
		filters={"uwm_hrms_approval_status": ["in", [st["rejected_dept_head"], st["rejected_md"], st["rejected_hr"], st["rejected"]]],
		         "creation": [">=", add_days(today, -60)]},
		fields=["name", "employee_name", "leave_type", "from_date", "to_date", "half_day", "total_leave_days", "rejected_by",
		        "rejection_date", "rejection_level", "reject_reason", "modified"],
		order_by="modified desc", limit_page_length=30, ignore_permissions=True)
	return [{"name": r.name, "employee_name": r.employee_name, "leave_type": r.leave_type, "from_date": _iso(r.from_date),
	         "to_date": _iso(r.to_date), "half_day": 1 if r.half_day else 0, "days": 0.5 if r.half_day else flt(r.total_leave_days),
	         "by": _user_name(r.rejected_by), "level": r.rejection_level or "", "on": _iso(r.rejection_date or r.modified)[:10],
	         "reason": _clean(r.reject_reason, 200)} for r in rows]


def _punch_audit(today):
	if not frappe.db.exists("DocType", "UWM Punch Audit"):
		return None
	since = add_days(today, -7)

	def q(sql):
		return frappe.db.sql(sql, since)[0][0] or 0

	return {
		"total": q("select count(*) from `tabUWM Punch Audit` where creation>=%s"),
		"outside_radius": q("select count(*) from `tabUWM Punch Audit` where creation>=%s and radius_m>0 and distance_m>radius_m"),
		"weak_face": q("select count(*) from `tabUWM Punch Audit` where creation>=%s and face_threshold>0 and face_distance>=0.85*face_threshold"),
		"shared_device": q("select count(*) from (select device_id from `tabUWM Punch Audit` where creation>=%s and ifnull(device_id,'')!='' "
		                   "group by device_id having count(distinct employee)>1) t"),
		"unreviewed": q("select count(*) from `tabUWM Punch Audit` where creation>=%s and ifnull(reviewed,0)=0"),
	}


def _holidays(today):
	lists = {frappe.db.get_value("Company", c, "default_holiday_list") for c in frappe.get_all("Company", pluck="name")}
	lists.discard(None)
	seen = {}
	lo, hi = add_days(today, -60), add_days(today, 400)
	for hl in lists:
		for h in frappe.get_all("Holiday", filters={"parent": hl, "weekly_off": 0, "holiday_date": ["between", [lo, hi]]},
		                        fields=["holiday_date", "description"], limit_page_length=0):
			seen[str(h.holiday_date)] = _clean(h.description, 80) or "Holiday"
	if frappe.db.exists("DocType", "UWM National Holiday"):
		for h in frappe.get_all("UWM National Holiday", filters={"is_active": 1, "holiday_date": ["between", [lo, hi]]},
		                        fields=["holiday_date", "description"], limit_page_length=0):
			seen.setdefault(str(h.holiday_date), _clean(h.description, 80) or "Holiday")
	return [{"date": d, "name": n} for d, n in sorted(seen.items())]


@frappe.whitelist()
def get_md_insights():
	"""Read-only numbers for the lower half of the MD dashboard. Each block fails on its own, so one bad query never blanks the page."""
	_require()
	api = _api()
	today = nowdate()
	out = {"today": today}
	for key, fn in (("attendance", lambda: _attendance(today)), ("leave_month", lambda: _leave_month(today, api)),
	                ("dept_heads", lambda: _dh_performance(today, api)), ("rejected", lambda: _rejected(today, api)),
	                ("holidays", lambda: _holidays(today))):
		try:
			out[key] = fn()
		except Exception:
			frappe.log_error(frappe.get_traceback(), "MD dashboard: " + key)
			out[key] = None
	return out
