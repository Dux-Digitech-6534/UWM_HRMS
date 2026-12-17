import frappe
from frappe.model.document import Document


class UWMEmployeeFace(Document):
	def validate(self):
		if self.is_active:
			for name in frappe.get_all("UWM Employee Face", filters={"employee": self.employee, "is_active": 1, "name": ["!=", self.name]}, pluck="name"):
				frappe.db.set_value("UWM Employee Face", name, "is_active", 0)
