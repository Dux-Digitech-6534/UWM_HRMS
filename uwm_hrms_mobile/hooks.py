app_name = "uwm_hrms_mobile"
app_title = "UWM HRMS Mobile"
app_publisher = "DUX Digitech"
app_description = "Ujjain Waste Management HRMS mobile backend and hosted SPA (copied from JEW HRMS Mobile, JEW rules switched off)"
app_email = "admin@duxdigitech.in"
app_license = "mit"

required_apps = ["frappe", "erpnext", "hrms"]

# The mobile web app: https://<site>/uwm-hrms/m
website_route_rules = [
	{"from_route": "/uwm-hrms", "to_route": "uwm_hrms"},
	{"from_route": "/uwm-hrms/<path:app_path>", "to_route": "uwm_hrms"},
]

# Leave visibility for approvers (Dept Head / HR) in the app and in Desk
permission_query_conditions = {
	"Leave Application": "uwm_hrms_mobile.api.leave_application_permission_query",
	"Leave Details": "uwm_hrms_mobile.api.leave_details_permission_query",
}
has_permission = {
	"Leave Application": "uwm_hrms_mobile.api.leave_application_has_permission",
	"Leave Details": "uwm_hrms_mobile.api.leave_details_has_permission",
}

# NOT carried over from JEW: Email Queue override (SMTP failover), Sales / Purchase Invoice naming, salary-slip and
# statutory-deduction syncs, Sunday holiday-list assignment, National Holiday Duty flag, CL monthly cap and pending-leave
# balance checks, birthday leave policy.
doc_events = {
	"Leave Application": {
		"before_insert": "uwm_hrms_mobile.api.set_initial_leave_approval_stage",
		"after_insert": "uwm_hrms_mobile.api.send_initial_leave_stage_email",
		"validate": [
			"uwm_hrms_mobile.api.sync_leave_terminal_status",
		],
	},
	"Employee": {
		"on_update": [
			# A Department Head (Dept Head Email) gets the "Punch Audit Team Only" role -> opens Punch audit, sees own team only
			"uwm_hrms_mobile.punch_audit.on_employee_update",
		],
	},
	"Employee Checkin": {
		"before_validate": "uwm_hrms_mobile.attendance_fields.populate_employee_checkin_fields",
	},
	"Attendance": {
		"before_validate": "uwm_hrms_mobile.attendance_fields.populate_attendance_fields",
	},
}

# NOT carried over from JEW: Sunday rules, month-end salary slips, work-anniversary / birthday mails, failed-email alerts,
# the 10:00 daily staff attendance mail (JEW recipients).
scheduler_events = {
	"daily": [
		# Past days with check-ins but no Attendance: IN+OUT -> Attendance; IN only -> left for the employee's regularization.
		"uwm_hrms_mobile.api.process_missing_attendance",
		# Reminder every few days to whoever a leave is waiting with (nothing is auto-approved).
		"uwm_hrms_mobile.api.auto_approve_stale_owner_leaves",
		# Punch audit photos older than the retention period are deleted (default 90 days).
		"uwm_hrms_mobile.punch_audit.daily_purge",
	],
}
