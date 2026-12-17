"""Department Head Dashboard backend (page: dh-dashboard).

What a Department Head needs in one place:
  * the requests waiting for HIS decision - leave (Department Head stage), late coming / early going, On Duty and
    attendance regularization;
  * his team today (present, half day, on leave, absent, not punched in yet), with this month's attendance and the late /
    early count that turns a day into a half day;
  * team leave coming up, blocked punches (fake GPS / shared phone), birthdays, holidays, his own decisions this month and
    which of his people have no registered face or no assigned location.

Nothing about deciding is re-implemented here: every list is produced by the existing, permission-checked
uwm_hrms_mobile.api functions (get_pending_leaves, get_pending_late_early, get_pending_on_duty, get_regularizations,
get_team_leaves, get_my_decisions), so a Department Head sees exactly what the mobile app shows him. The page calls the
existing approve_leave / reject_leave / decide_late_early / decide_on_duty / decide_regularization /
change_employee_attendance / hod_cancel_leave to act. This module only READS.

"My team" = the people whose Department Head he is, plus (level by level) the teams of the Department Heads who report to
him - the same set the attendance calendar uses (api._attendance_team_names).

Preview: a System Manager (HR admin) may pass as_user to see a Department Head's dashboard read only. Nothing is changed;
the page disables the action buttons in preview.
"""
import contextlib
from datetime import datetime

import frappe
from frappe import _
from frappe.utils import add_days, cint, date_diff, flt, get_datetime, getdate, nowdate, strip_html

_PRESENT = ("Present", "Work From Home")


def _api():
	from uwm_hrms_mobile import api
	return api


def _clean(text, limit=400):
	t = " ".join(strip_html(str(text or "")).split())
	return t if len(t) <= limit else t[: limit - 3].rstrip() + "..."


def _iso(value):
	return str(value) if value else ""


def _hhmm(value):
	try:
		return get_datetime(value).strftime("%H:%M") if value else ""
	except Exception:
		return ""


def _data(res, key):
	"""api functions answer with _ok({...}); take one list out of it, [] when refused."""
	if not isinstance(res, dict) or not res.get("ok"):
		return []
	return res.get(key) or (res.get("data") or {}).get(key) or []


@contextlib.contextmanager
def _as(user):
	"""Run the api helpers as `user` (they read frappe.session.user), then switch back."""
	original = frappe.session.user
	if user and user != original:
		frappe.set_user(user)
	try:
		yield
	finally:
		if frappe.session.user != original:
			frappe.set_user(original)


def _viewer(as_user=None):
	"""-> (user whose team is shown or None, preview?, can_preview?)."""
	api = _api()
	api._require_login()
	me = frappe.session.user
	can_preview = me == "Administrator" or "System Manager" in set(frappe.get_roles(me))
	if as_user and str(as_user).lower() != str(me).lower():
		if not can_preview:
			frappe.throw(_("Permission denied"), frappe.PermissionError)
		if not frappe.db.exists("User", as_user):
			frappe.throw(_("User not found"), frappe.DoesNotExistError)
		return as_user, True, can_preview
	if api._is_any_dept_head(me):
		return me, False, can_preview
	if can_preview:
		return None, False, can_preview
	frappe.throw(_("This page is for Department Heads."), frappe.PermissionError)


def _heads():
	"""Department Heads (with team size) for the preview picker."""
	rows = frappe.db.sql(
		"select lower(custom_dept_head_email), count(*) from `tabEmployee` where status='Active' and ifnull(custom_dept_head_email,'')!='' "
		"group by 1 order by 2 desc")
	out = []
	for email, n in rows:
		user = frappe.db.get_value("User", {"email": email}, "name") or (email if frappe.db.exists("User", email) else None)
		if not user:
			continue
		out.append({"user": user, "name": _api()._user_display_name(user) or user, "people": n})
	return out


def _team(user):
	"""-> (Employee rows of my team without myself, my own Employee row or None)."""
	api = _api()
	own = None
	try:
		own = api._get_employee_for_user(user)
	except Exception:
		pass
	names = set(api._attendance_team_names(user))
	if own:
		names.discard(own.name)
	ids = sorted(names)
	emps = frappe.get_all(
		"Employee", filters={"name": ["in", ids or ["__none__"]], "status": "Active"}, limit_page_length=0,
		fields=["name", "employee_name", "designation", "department", "custom_project", "date_of_birth", "date_of_joining"])
	return emps, own


def _in(ids):
	return list(ids) or ["__none__"]


# ----------------------------------------------------------------------------------------------------------------
# Waiting for my decision
# ----------------------------------------------------------------------------------------------------------------
def _pending(user, team_ids):
	api = _api()
	st = api.APPROVAL_STATUSES
	out = {"leave": [], "le": [], "od": [], "reg": [], "od_available": 1}
	try:
		for r in _data(api.get_pending_leaves(), "leaves"):
			# Department Head stage only: MD / HR stage belong to the MD and HR dashboards
			if (r.get("uwm_hrms_approval_status") or "") != st["pending_dept_head"]:
				continue
			half = 1 if r.get("half_day") else 0
			out["leave"].append({
				"id": r["name"], "employee": r["employee"], "who": r.get("employee_name") or r["employee"],
				"role": r.get("ctx_designation") or "", "type": r.get("leave_type") or "",
				"from": _iso(r.get("from_date")), "to": _iso(r.get("to_date")), "half": half,
				"days": 0.5 if half else (flt(r.get("total_leave_days")) or date_diff(r["to_date"], r["from_date"]) + 1),
				"reason": _clean(r.get("description")) or "No reason written.", "applied": _iso(r.get("creation")),
				"bal": r.get("ctx_leave_balance"), "recent": r.get("recent_leave_count"), "after": r.get("recent_leave_after_count")})
	except Exception:
		frappe.log_error(frappe.get_traceback(), "DH dashboard: leave")

	try:
		for r in _data(api.get_pending_late_early(), "applications"):
			emp = r.get("employee")
			limit = cint(api._hr_rule("late.combined", api.LATE_EARLY_HALF_DAY_THRESHOLD, emp))
			out["le"].append({
				"id": r["name"], "employee": emp, "who": r.get("employee_name") or emp, "role": r.get("ctx_designation") or "",
				"type": r.get("application_type") or "", "on": _iso(r.get("application_date")), "time": _hhmm(r.get("expected_time")) or str(r.get("expected_time") or "")[:5],
				"reason": _clean(r.get("reason")) or "No reason written.", "applied": _iso(r.get("creation")),
				"month": cint(r.get("ctx_month_late_early")), "limit": limit})
	except Exception:
		frappe.log_error(frappe.get_traceback(), "DH dashboard: late early")

	try:
		me = str(frappe.session.user).lower()
		for r in _data(api.get_pending_on_duty(), "requests"):
			if r.get("employee") not in team_ids and not api._in_hod_scope(r.get("employee")):
				continue
			meta = frappe.db.get_value("Attendance Request", r["name"], ["creation", "jew_od_status"], as_dict=True) or {}
			status = meta.get("jew_od_status") or ""
			final = status == "Pending" or bool(api._od_final_dept_head(r["employee"])) or bool(api._od_np26_employee(r["employee"]))
			half = 1 if r.get("half_day") else 0
			out["od"].append({
				"id": r["name"], "employee": r["employee"], "who": r.get("employee_name") or r["employee"], "role": "",
				"from": _iso(r.get("from_date")), "to": _iso(r.get("to_date")), "half": half,
				"days": 0.5 if half else date_diff(r["to_date"], r["from_date"]) + 1,
				"reason": _clean(r.get("explanation")) or "No reason written.", "applied": _iso(meta.get("creation")), "final": 1 if final else 0})
	except Exception:
		# a Department Head without the Admin role cannot open the On Duty list in the app either
		out["od_available"] = 0

	try:
		for r in _data(api.get_regularizations("Pending"), "regularizations"):
			out["reg"].append({
				"id": r["name"], "employee": r["employee"], "who": r.get("employee_name") or r["employee"], "role": r.get("ctx_designation") or "",
				"type": r.get("issue_type") or "", "on": _iso(r.get("attendance_date")), "inT": _hhmm(r.get("in_time")), "outT": _hhmm(r.get("out_time")),
				"reason": _clean(r.get("remarks")) or "No reason written.", "applied": _iso(r.get("creation"))})
	except Exception:
		frappe.log_error(frappe.get_traceback(), "DH dashboard: regularization")

	# This is the Department Head's OWN team view. A person who also holds an admin / System Manager role would otherwise get
	# every employee's On Duty and regularization from the api (admin scope), so keep only his own team here.
	for k in ("leave", "le", "od", "reg"):
		out[k] = [x for x in out[k] if x["employee"] in team_ids]

	# fill the designation where the api row had none (On Duty rows)
	need = {x["employee"] for k in ("leave", "le", "od", "reg") for x in out[k] if not x.get("role")}
	if need:
		des = {e.name: e.designation for e in frappe.get_all("Employee", filters={"name": ["in", list(need)]}, fields=["name", "designation"])}
		for k in ("leave", "le", "od", "reg"):
			for x in out[k]:
				if not x.get("role"):
					x["role"] = des.get(x["employee"]) or ""
	return out


# ----------------------------------------------------------------------------------------------------------------
# My team today
# ----------------------------------------------------------------------------------------------------------------
def _team_today(emps, today):
	api = _api()
	ids = [e.name for e in emps]
	m0 = today[:8] + "01"
	projects = {p.name: (p.project_name or p.name) for p in frappe.get_all("Project", fields=["name", "project_name"], limit_page_length=0)}

	att = {}
	for e, s in frappe.db.sql("select employee, status from `tabAttendance` where docstatus=1 and attendance_date=%s and employee in %s", (today, _in(ids))):
		att[e] = s
	first_in = {}
	for e, lt, t in frappe.db.sql(
		"select employee, log_type, time from `tabEmployee Checkin` where time >= %s and time < %s and employee in %s order by time",
		(today, add_days(today, 1), _in(ids))):
		cur = first_in.get(e)
		if lt == "IN" and (cur is None or cur[0] != "IN"):
			first_in[e] = ("IN", t)
		elif cur is None:
			first_in[e] = (lt, t)
	leave_today = {}
	for e, lt, f, t, h in frappe.db.sql(
		"select employee, leave_type, from_date, to_date, ifnull(half_day,0) from `tabLeave Application` where docstatus=1 and status='Approved' "
		"and from_date<=%s and to_date>=%s and employee in %s", (today, today, _in(ids))):
		leave_today[e] = (lt, f, t, h)

	month = {}
	for e, s, c in frappe.db.sql(
		"select employee, status, count(*) from `tabAttendance` where docstatus=1 and attendance_date between %s and %s and employee in %s group by employee, status",
		(m0, today, _in(ids))):
		month.setdefault(e, {})[s] = c

	# Late coming / early going: one DAY counts once per type. The auto-detected regularization and the employee's own request for the
	# same day are the same event, so they are not added together here.
	late_days, early_days = {}, {}
	if frappe.db.exists("DocType", "UWM Attendance Regularization"):
		for e, t, d in frappe.db.sql(
			"select employee, issue_type, attendance_date from `tabUWM Attendance Regularization` where attendance_date between %s and %s and issue_type in ('Late Coming','Early Going') "
			"and status != 'Rejected' and employee in %s", (m0, today, _in(ids))):
			(late_days if t == "Late Coming" else early_days).setdefault(e, set()).add(str(d))
	if frappe.db.exists("DocType", "UWM Late Early Application"):
		for e, t, d in frappe.db.sql(
			"select employee, application_type, application_date from `tabUWM Late Early Application` where application_date between %s and %s and status in %s and employee in %s",
			(m0, today, tuple(api.LATE_EARLY_ACTIVE_STATUSES), _in(ids))):
			(late_days if t == "Late Coming" else early_days).setdefault(e, set()).add(str(d))
	late = {k: len(v) for k, v in late_days.items()}
	early = {k: len(v) for k, v in early_days.items()}

	# "On attendance" = has an attendance record or a punch in the last 30 days (or today). People who never punch (valvemen, guards,
	# staff kept only on the master) are not counted as "not punched in yet".
	tracked = {r[0] for r in frappe.db.sql("select distinct employee from `tabAttendance` where docstatus=1 and attendance_date >= %s and employee in %s", (add_days(today, -30), _in(ids)))}
	tracked |= {r[0] for r in frappe.db.sql("select distinct employee from `tabEmployee Checkin` where time >= %s and employee in %s", (add_days(today, -30), _in(ids)))}

	face = {r[0] for r in frappe.db.sql("select distinct employee from `tabUWM Employee Face` where is_active=1 and employee in %s", (_in(ids),))}
	loc = {r[0] for r in frappe.db.sql("select distinct employee from `tabUWM Employee Location Assignment` where is_active=1 and employee in %s", (_in(ids),))}

	rows = []
	for e in emps:
		s = att.get(e.name)
		punched = e.name in first_in
		lv = leave_today.get(e.name)
		if s in _PRESENT or (punched and s in (None, *_PRESENT)):
			st = "present"
		elif s == "Half Day":
			st = "half"
		elif s == "On Leave" or (lv and not lv[3] and not punched):
			st = "leave"
		elif s == "Absent":
			st = "absent"
		elif e.name in tracked:
			st = "notyet"
		else:
			st = "none"
		note = ""
		if st == "leave" and lv:
			note = lv[0] if str(lv[1]) == str(lv[2]) else "{0}, {1} to {2}".format(lv[0], getdate(lv[1]).strftime("%-d %b"), getdate(lv[2]).strftime("%-d %b"))
		elif st == "half":
			note = "Half day"
		m = month.get(e.name, {})
		pd = sum(m.get(k, 0) for k in _PRESENT) + 0.5 * m.get("Half Day", 0)
		if punched and s is None:
			pd += 1
		start = max(getdate(m0), getdate(e.date_of_joining)) if e.date_of_joining else getdate(m0)
		days = max(date_diff(today, start) + 1, 1)
		rows.append({
			"id": e.name, "n": e.employee_name or e.name, "r": e.designation or "", "p": projects.get(e.custom_project, e.custom_project or ""),
			"st": st, "in": _hhmm(first_in[e.name][1]) if punched and first_in[e.name][0] == "IN" else "", "note": note,
			"pd": round(min(pd, days), 1), "days": days, "late": late.get(e.name, 0), "early": early.get(e.name, 0),
			"on": 1 if e.name in tracked else 0, "face": 1 if e.name in face else 0, "loc": 1 if e.name in loc else 0})
	rows.sort(key=lambda r: (r["n"] or "").lower())
	return rows


@frappe.whitelist()
def get_dh_overview(as_user=None):
	"""{me, today, preview, can_preview, heads, pending{leave,le,od,reg,od_available}, team[], caps}."""
	user, preview, can_preview = _viewer(as_user)
	api = _api()
	today = nowdate()
	out = {"today": today, "preview": 1 if preview else 0, "can_preview": 1 if can_preview else 0, "viewing": user or "",
	       "heads": _heads() if can_preview else [], "no_team": 0}
	if user is None:
		out.update(no_team=1, me={"name": "", "team": 0}, pending={"leave": [], "le": [], "od": [], "reg": [], "od_available": 1}, team=[], caps={})
		return out
	with _as(user):
		emps, own = _team(user)
		team_ids = {e.name for e in emps}
		direct = len(api._dept_head_team(user))
		out["me"] = {"name": (own.employee_name if own else None) or api._user_display_name(user) or user, "employee": own.name if own else "",
		             "designation": (own.designation if own else "") or "", "department": (own.department if own else "") or "",
		             "branch": (own.branch if own else "") or "", "team": len(emps), "direct": direct}
		out["pending"] = _pending(user, team_ids)
		out["team"] = _team_today(emps, today)
		out["caps"] = {"threshold": cint(api.LATE_EARLY_HALF_DAY_THRESHOLD), "req_cap": cint(api.LATE_EARLY_MONTHLY_REQUEST_CAP)}
	return out


# ----------------------------------------------------------------------------------------------------------------
# One person, one month: when he punched in and out, day by day
# ----------------------------------------------------------------------------------------------------------------
@frappe.whitelist()
def get_dh_employee_month(employee, month=None, as_user=None):
	"""Day by day punch log of one person of my team for a month (default: this month).

	-> {employee{id,name,designation,project}, month 'YYYY-MM', today, days[{date, wd, in, out, hours, punches[{t, type}], status, leave}], total{...}}
	Only a person of the Department Head's own team can be opened.
	"""
	user, preview, can_preview = _viewer(as_user)
	today = nowdate()
	if user is None:
		frappe.throw(_("This page is for Department Heads."), frappe.PermissionError)
	m0 = (str(month or today)[:7] + "-01")
	try:
		m0 = str(getdate(m0))
	except Exception:
		m0 = today[:8] + "01"
	if m0 > today[:8] + "01":
		m0 = today[:8] + "01"
	if date_diff(today[:8] + "01", m0) > 400:
		frappe.throw(_("Only the last 12 months can be opened."))
	m1 = min(str(frappe.utils.get_last_day(m0)), today)

	with _as(user):
		emps, own = _team(user)
	by_id = {e.name: e for e in emps}
	e = by_id.get(employee)
	if not e:
		frappe.throw(_("This person is not in your team."), frappe.PermissionError)
	projects = {p.name: (p.project_name or p.name) for p in frappe.get_all("Project", fields=["name", "project_name"], limit_page_length=0)}

	punches = {}
	for lt, t in frappe.db.sql(
		"select log_type, time from `tabEmployee Checkin` where employee=%s and time >= %s and time < %s order by time",
		(employee, m0, add_days(m1, 1))):
		punches.setdefault(str(get_datetime(t).date()), []).append({"t": get_datetime(t).strftime("%H:%M"), "type": lt or "", "_dt": get_datetime(t)})
	att = {str(d): (s, ifn) for d, s, ifn in frappe.db.sql(
		"select attendance_date, status, ifnull(leave_type,'') from `tabAttendance` where docstatus=1 and employee=%s and attendance_date between %s and %s", (employee, m0, m1))}
	leaves = frappe.db.sql(
		"select leave_type, from_date, to_date, ifnull(half_day,0) from `tabLeave Application` where docstatus=1 and status='Approved' and employee=%s and from_date<=%s and to_date>=%s",
		(employee, m1, m0))

	days, tot = [], {"present": 0, "half": 0, "leave": 0, "absent": 0, "none": 0}
	d = getdate(m0)
	end = getdate(m1)
	while d <= end:
		k = str(d)
		ps = punches.get(k, [])
		ins = [p for p in ps if p["type"] == "IN"]
		outs = [p for p in ps if p["type"] == "OUT"]
		tin = ins[0] if ins else (ps[0] if ps else None)
		tout = outs[-1] if outs else None
		hours = None
		if tin and tout and tout["_dt"] > tin["_dt"]:
			hours = round((tout["_dt"] - tin["_dt"]).total_seconds() / 3600.0, 1)
		s = att.get(k)
		lv = next((l for l in leaves if getdate(l[1]) <= d <= getdate(l[2])), None)
		if s and s[0] in _PRESENT:
			st = "present"
		elif s and s[0] == "Half Day":
			st = "half"
		elif (s and s[0] == "On Leave") or (lv and not ps):
			st = "leave"
		elif s and s[0] == "Absent":
			st = "absent"
		elif ps:
			st = "present"
		else:
			st = "none"
		tot[st] += 1
		days.append({"date": k, "wd": d.strftime("%a"), "in": tin["t"] if tin else "", "out": tout["t"] if tout else "", "hours": hours,
		             "punches": [{"t": p["t"], "type": p["type"]} for p in ps], "status": st,
		             "leave": (s[1] if s and s[0] == "On Leave" and s[1] else (lv[0] if lv else ""))})
		d = add_days(d, 1)
		d = getdate(d)
	return {"employee": {"id": e.name, "name": e.employee_name or e.name, "designation": e.designation or "", "project": projects.get(e.custom_project, e.custom_project or "")},
	        "month": m0[:7], "today": today, "days": days, "total": tot}


# ----------------------------------------------------------------------------------------------------------------
# One person: which days were late coming / early going this month (the same records the count on the card uses)
# ----------------------------------------------------------------------------------------------------------------
@frappe.whitelist()
def get_dh_late_early(employee, as_user=None):
	"""-> {employee{}, month, late, early, items[{date, wd, kind late|early, src reg|app, status, time, plan, note}]} for this month."""
	user, preview, can_preview = _viewer(as_user)
	api = _api()
	today = nowdate()
	if user is None:
		frappe.throw(_("This page is for Department Heads."), frappe.PermissionError)
	m0 = today[:8] + "01"
	with _as(user):
		emps, own = _team(user)
	e = {x.name: x for x in emps}.get(employee)
	if not e:
		frappe.throw(_("This person is not in your team."), frappe.PermissionError)

	first_in, last_out = {}, {}
	for lt, t in frappe.db.sql(
		"select log_type, time from `tabEmployee Checkin` where employee=%s and time >= %s and time < %s order by time", (employee, m0, add_days(today, 1))):
		k = str(get_datetime(t).date())
		if lt == "IN":
			first_in.setdefault(k, get_datetime(t))
		elif lt == "OUT":
			last_out[k] = get_datetime(t)

	items = []

	def _add(day, kind, src, status, plan, note):
		k = str(day)
		t = first_in.get(k) if kind == "late" else last_out.get(k)
		items.append({"date": k, "wd": getdate(day).strftime("%a"), "kind": kind, "src": src, "status": status or "",
		              "time": t.strftime("%H:%M") if t else "", "plan": plan, "note": _clean(note, 160)})

	if frappe.db.exists("DocType", "UWM Attendance Regularization"):
		for day, it, st, rem in frappe.db.sql(
			"select attendance_date, issue_type, status, remarks from `tabUWM Attendance Regularization` where employee=%s and attendance_date between %s and %s "
			"and issue_type in ('Late Coming','Early Going') and status != 'Rejected'", (employee, m0, today)):
			_add(day, "late" if it == "Late Coming" else "early", "reg", st, "", rem)
	if frappe.db.exists("DocType", "UWM Late Early Application"):
		for day, at, st, reason, exp in frappe.db.sql(
			"select application_date, application_type, status, reason, expected_time from `tabUWM Late Early Application` where employee=%s and application_date between %s and %s "
			"and status in %s", (employee, m0, today, tuple(api.LATE_EARLY_ACTIVE_STATUSES))):
			_add(day, "late" if at == "Late Coming" else "early", "app", st, ("{:02d}:{:02d}".format(int(exp.total_seconds() // 3600), int(exp.total_seconds() % 3600 // 60)) if hasattr(exp, "total_seconds") else str(exp)[:5]) if exp else "", reason)
	# one row per day and type: the request and the auto-detected regularization of the same day are one event
	merged = {}
	for i in items:
		k = (i["date"], i["kind"])
		m = merged.get(k)
		if not m:
			merged[k] = dict(i, srcs=[i["src"]])
			continue
		m["srcs"].append(i["src"])
		if i["src"] == "app":  # the employee's own request is the main record: its status, asked-for time and reason
			m["status"], m["plan"] = i["status"], i["plan"] or m["plan"]
			m["note"] = i["note"] or m["note"]
		elif not m["note"] and i["note"]:
			m["note"] = i["note"]
	items = []
	for m in merged.values():
		m["src"] = "both" if len(set(m["srcs"])) > 1 else m["srcs"][0]
		m.pop("srcs", None)
		items.append(m)
	items.sort(key=lambda r: (r["date"], r["kind"]), reverse=True)
	return {"employee": {"id": e.name, "name": e.employee_name or e.name, "designation": e.designation or ""}, "month": m0[:7],
	        "late": len([i for i in items if i["kind"] == "late"]), "early": len([i for i in items if i["kind"] == "early"]), "items": items}


# ----------------------------------------------------------------------------------------------------------------
# Insights (each block fails on its own)
# ----------------------------------------------------------------------------------------------------------------
def _series(ids, today):
	days = {}
	for d, s, c in frappe.db.sql(
		"select attendance_date, status, count(*) from `tabAttendance` where docstatus=1 and attendance_date between %s and %s and employee in %s group by attendance_date, status",
		(add_days(today, -13), add_days(today, -1), _in(ids))):
		x = days.setdefault(str(d), {"present": 0, "half": 0, "leave": 0, "absent": 0})
		if s in _PRESENT:
			x["present"] += c
		elif s == "Half Day":
			x["half"] += c
		elif s == "On Leave":
			x["leave"] += c
		elif s == "Absent":
			x["absent"] += c
	return [dict(date=d, **days[d]) for d in sorted(days)]


def _att_detail(emps, today):
	"""Who took a half day / leave / was absent on which day: the same days and people the Team attendance numbers count."""
	by = {e.name: e for e in emps}
	kind = {"Half Day": "half", "On Leave": "leave", "Absent": "absent"}
	rows = frappe.db.sql(
		"select employee, attendance_date, status, ifnull(leave_type,'') from `tabAttendance` where docstatus=1 and attendance_date between %s and %s "
		"and status in ('Half Day','On Leave','Absent') and employee in %s order by attendance_date",
		(add_days(today, -13), add_days(today, -1), _in(by)))
	return [{"id": e, "n": by[e].employee_name or e, "r": by[e].designation or "", "date": str(d), "st": kind[s], "lt": lt} for e, d, s, lt in rows if e in by]


def _leave_month(ids, today, api):
	st = api.APPROVAL_STATUSES
	m0 = today[:8] + "01"
	m1 = str(frappe.utils.get_last_day(today))
	open_ = {s: c for s, c in frappe.db.sql(
		"select uwm_hrms_approval_status, count(*) from `tabLeave Application` where docstatus=0 and employee in %s group by uwm_hrms_approval_status", (_in(ids),))}
	lwp = frappe.db.sql(
		"select ifnull(sum(total_leave_days),0) from `tabLeave Application` where leave_type='Leave Without Pay' and from_date between %s and %s and docstatus<2 "
		"and status not in ('Rejected','Cancelled') and employee in %s", (m0, m1, _in(ids)))[0][0]
	types = [{"leave_type": t, "days": flt(d, 1), "count": c} for t, d, c in frappe.db.sql(
		"select leave_type, sum(total_leave_days), count(*) from `tabLeave Application` where docstatus=1 and status='Approved' and from_date between %s and %s "
		"and employee in %s group by leave_type order by sum(total_leave_days) desc", (m0, m1, _in(ids)))]
	top = [{"name": n, "days": flt(d, 1), "count": c} for n, d, c in frappe.db.sql(
		"select employee_name, sum(total_leave_days), count(*) from `tabLeave Application` where docstatus=1 and status='Approved' and from_date>=%s and employee in %s "
		"group by employee order by sum(total_leave_days) desc limit 5", (add_days(today, -90), _in(ids)))]
	return {"with_dh": open_.get(st["pending_dept_head"], 0), "with_md": open_.get(st["pending_md"], 0),
	        "with_hr": open_.get(st["pending_hr"], 0) + open_.get(st["pending_admin"], 0), "lwp_days": flt(lwp, 1), "by_type": types, "top": top,
	        "month_label": getdate(today).strftime("%B %Y")}


def _team_leaves(today):
	api = _api()
	out = []
	for r in _data(api.get_team_leaves(days_back=1), "leaves"):
		if str(r.get("from_date")) > add_days(today, 75):
			continue
		half = 1 if r.get("half_day") else 0
		status = r.get("approval_status") or r.get("status") or ""
		if r.get("approved"):
			label = "Approved"
		elif status == api.APPROVAL_STATUSES["pending_dept_head"]:
			label = "With the Department Head"
		elif status == api.APPROVAL_STATUSES["pending_md"]:
			label = "With the MD"
		else:
			label = "With HR"
		out.append({
			"id": r["name"], "employee": r["employee"], "who": r.get("employee_name") or r["employee"], "type": r.get("leave_type") or "",
			"from": _iso(r.get("from_date")), "to": _iso(r.get("to_date")), "half": half,
			"days": 0.5 if half else (flt(r.get("total_leave_days")) or date_diff(r["to_date"], r["from_date"]) + 1),
			"st": label, "approved": 1 if r.get("approved") else 0, "partial": 1 if (r.get("approved") and not half) else 0})
	out.sort(key=lambda r: (r["from"], r["who"]))
	return out


def _alerts(own, today):
	if not own:
		return []
	rows = frappe.get_all(
		"UWM HRMS Notification", filters={"employee": own.name, "creation": [">=", add_days(today, -7)]},
		or_filters=[["title", "like", "Shared phone blocked%"], ["title", "like", "Fake GPS blocked%"]],
		fields=["name", "title", "message", "creation", "is_read"], order_by="creation desc", limit_page_length=20)
	return [{"id": r.name, "title": r.title.split(" - ")[0], "text": _clean(r.message, 260), "on": _iso(r.creation), "read": cint(r.is_read)} for r in rows]


def _birthdays(emps, today):
	t = getdate(today)
	out = []
	for e in emps:
		if not e.date_of_birth:
			continue
		b = getdate(e.date_of_birth)
		try:
			nxt = b.replace(year=t.year)
		except ValueError:   # 29 Feb
			nxt = b.replace(year=t.year, day=28)
		if nxt < t:
			try:
				nxt = b.replace(year=t.year + 1)
			except ValueError:
				nxt = b.replace(year=t.year + 1, day=28)
		n = (nxt - t).days
		if n <= 7:
			out.append({"id": e.name, "n": e.employee_name or e.name, "r": e.designation or "", "d": str(nxt), "in": n})
	out.sort(key=lambda r: (r["in"], r["n"]))
	return out


def _decisions():
	api = _api()
	res = api.get_my_decisions()
	if not isinstance(res, dict) or not res.get("ok"):
		return {"counts": {}, "recent": []}
	d = res.get("data") or {k: res.get(k) for k in ("leave", "attendance", "regularization", "late_early", "on_duty")}
	counts = {"approved": 0, "rejected": 0, "attendance": len(d.get("attendance") or []), "regularization": len(d.get("regularization") or [])}
	recent = []
	for kind in ("leave", "late_early", "on_duty", "regularization", "attendance"):
		for r in d.get(kind) or []:
			action = str(r.get("action") or "")
			rejected = action.lower().startswith("reject")
			if kind in ("leave", "late_early", "on_duty"):
				counts["rejected" if rejected else "approved"] += 1
			try:
				on = datetime.strptime(r.get("on") or "", "%d/%m/%Y %H:%M")
			except Exception:
				on = None
			recent.append({"kind": kind, "who": r.get("employee_name") or "", "what": r.get("what") or "", "action": action, "rejected": 1 if rejected else 0,
			               "on": on.strftime("%Y-%m-%d %H:%M") if on else ""})
	recent.sort(key=lambda r: r["on"], reverse=True)
	return {"counts": counts, "recent": recent[:12]}


@frappe.whitelist()
def get_dh_insights(as_user=None):
	"""Read-only numbers for the lower half of the dashboard. Each block fails on its own."""
	user, preview, can_preview = _viewer(as_user)
	today = nowdate()
	out = {"today": today}
	if user is None:
		return out
	api = _api()
	with _as(user):
		emps, own = _team(user)
		ids = [e.name for e in emps]
		blocks = (
			("series", lambda: _series(ids, today)),
			("att_detail", lambda: _att_detail(emps, today)),
			("leave_month", lambda: _leave_month(ids, today, api)),
			("team_leaves", lambda: _team_leaves(today)),
			("alerts", lambda: _alerts(own, today)),
			("birthdays", lambda: _birthdays(emps, today)),
			("decisions", _decisions),
			("holidays", lambda: __import__("uwm_hrms_mobile.md_dashboard", fromlist=["_holidays"])._holidays(today)),
		)
		for key, fn in blocks:
			try:
				out[key] = fn()
			except Exception:
				frappe.log_error(frappe.get_traceback(), "DH dashboard: " + key)
				out[key] = None
	return out
