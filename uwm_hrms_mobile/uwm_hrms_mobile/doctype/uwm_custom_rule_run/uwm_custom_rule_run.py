import frappe
from frappe.model.document import Document


class UWMCustomRuleRun(Document):
	def validate(self):
		if not self.is_new():
			frappe.throw("Rule run entries cannot be edited")
