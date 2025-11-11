from marshmallow import Schema, fields, validate, ValidationError, pre_load


class ComplaintSchema(Schema):
    user_id = fields.Str(required=True)
    title = fields.Str(required=True, validate=validate.Length(min=3, max=200))
    description = fields.Str(required=True, validate=validate.Length(min=5))
    # marshmallow v3 uses load_default instead of missing
    # department replaces category; allow it to be optional and default to None
    department = fields.Str(load_default=None)
    priority = fields.Str(load_default="Medium", validate=validate.OneOf(["Low", "Medium", "High"]))
    status = fields.Str(load_default="Pending", validate=validate.OneOf(["Pending", "In Progress", "Resolved", "Closed", "Rejected"]))
    # Summary removed — summaries are no longer stored

    @pre_load
    def strip_strings(self, data, **kwargs):
        # Trim whitespace for string fields
        for k, v in list(data.items()):
            if isinstance(v, str):
                data[k] = v.strip()
        return data


class FeedbackSchema(Schema):
    # complaint_id is optional to allow general site feedback not tied to a complaint
    complaint_id = fields.Str(allow_none=True, load_default=None)
    user_id = fields.Str(required=True)
    rating = fields.Int(required=True, validate=validate.Range(min=1, max=5))
    comment = fields.Str(allow_none=True)

    @pre_load
    def strip_strings(self, data, **kwargs):
        for k, v in list(data.items()):
            if isinstance(v, str):
                data[k] = v.strip()
        return data


class AuthSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=2))
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=6))
    role = fields.Str(load_default="student", validate=validate.OneOf(["student", "staff"]))
    # optional student/staff fields
    age = fields.Int(load_default=None, validate=validate.Range(min=0))
    department = fields.Str(load_default=None)
    year = fields.Int(load_default=None, validate=validate.Range(min=1, max=10))
    phone = fields.Str(load_default=None)
    address = fields.Str(load_default=None)
    contact = fields.Str(load_default=None)
