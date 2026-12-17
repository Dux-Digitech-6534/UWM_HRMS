import frappe
from frappe.model.document import Document
from frappe.utils import getdate

LEVEL_FIELD = {"Company": "company", "Project": "project", "Employee": "employee"}
LEVEL_CODE = {"Company": "C", "Project": "P", "Employee": "E"}


class UWMRuleOverride(Document):
	def validate(self):
		from uwm_hrms_mobile.rules import validate_value
		from uwm_hrms_mobile.rules_registry import REGISTRY

		rule = None
		if str(self.rule_key or "").startswith("custom:"):
			# a custom rule (HR Rules Center → Custom rules): the value is its mode for this Company / Project / Employee
			from uwm_hrms_mobile.rule_builder import validate_custom_override

			cr = validate_custom_override(self.rule_key, self.value)
			self.rule_label = cr.rule_name
			levels = "CPE"
		else:
			rule = REGISTRY.get(self.rule_key)
			if not rule:
				frappe.throw(f"Unknown rule: {self.rule_key}")
			self.rule_label = rule.label
			levels = rule.levels or ""
		if LEVEL_CODE[self.level] not in levels:
			frappe.throw(f"{self.rule_label} cannot be set per {self.level.lower()}")
		target_field = LEVEL_FIELD[self.level]
		if not self.get(target_field):
			frappe.throw(f"Select the {self.level.lower()}")
		for f in LEVEL_FIELD.values():  # keep only the target of this level
			if f != target_field:
				self.set(f, None)
		if self.level != "Employee":
			self.employee_name = None
		if self.to_date and getdate(self.to_date) < getdate(self.from_date):
			frappe.throw("Effective To is before Effective From")
		if not (self.reason or "").strip():
			frappe.throw("A reason is required")
		if rule:
			validate_value(rule, self.value)
		if self.is_active:
			clash = frappe.db.get_value("UWM Rule Override", {
				"rule_key": self.rule_key, "level": self.level, target_field: self.get(target_field),
				"is_active": 1, "from_date": self.from_date, "name": ("!=", self.name)})
			if clash:
				frappe.throw(f"An active override for this rule and {self.level.lower()} already starts on {self.from_date} ({clash})")

	def on_update(self):
		self._clear()

	def on_trash(self):
		self._clear()

	def _clear(self):
		from uwm_hrms_mobile.rules import clear_cache
		clear_cache()
		if str(self.rule_key or "").startswith("custom:"):
			from uwm_hrms_mobile import rule_engine
			rule_engine.clear_cache()
