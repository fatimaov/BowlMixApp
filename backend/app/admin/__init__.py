from flask_admin import Admin
from flask_admin.contrib.sqla import ModelView

from app.config import db
from app.models import (
    AccountToken,
    EmailRequest,
    Ingredient,
    IngredientCategory,
    PendingRegistration,
    SavedBowl,
    SavedBowlIngredient,
    SecurityRollout,
    User,
    UserIngredient,
)

admin = Admin(name="BowlMix Admin")
_models_registered = False


class BaseModelView(ModelView):
    column_display_pk = True

    def scaffold_list_columns(self):
        columns = super().scaffold_list_columns()
        return ["id", *[column for column in columns if column != "id"]]


class SecurityReadOnlyView(BaseModelView):
    list_template = "admin/security_list.html"
    list_description = ""
    can_create = False
    can_edit = False
    can_delete = False
    can_export = False
    can_view_details = False

    def is_action_allowed(self, name):
        return False


class SecurityRolloutView(SecurityReadOnlyView):
    column_list = ("id", "launched_at")
    list_description = "Records when email verification was activated. The launch date stays fixed after activation."


class PendingRegistrationView(SecurityReadOnlyView):
    column_list = ("id", "expires_at", "completed_at")
    list_description = "Tracks registrations awaiting email verification and account setup, including their expiry and completion times."


class AccountTokenView(SecurityReadOnlyView):
    column_list = ("id", "purpose", "user_id", "registration_id", "expires_at", "consumed_at")
    list_description = "Tracks verification and password reset links by purpose and owner, including expiry and use."


class EmailRequestView(SecurityReadOnlyView):
    column_list = ("id", "created_at")
    list_description = "Records email requests used to enforce sending limits. Only request IDs and times are shown here."


def register_model_views():
    global _models_registered

    if _models_registered:
        return

    admin.add_view(BaseModelView(User, db.session))
    admin.add_view(BaseModelView(IngredientCategory, db.session))
    admin.add_view(BaseModelView(Ingredient, db.session))
    admin.add_view(BaseModelView(UserIngredient, db.session))
    admin.add_view(BaseModelView(SavedBowl, db.session))
    admin.add_view(BaseModelView(SavedBowlIngredient, db.session))
    admin.add_view(SecurityRolloutView(SecurityRollout, db.session))
    admin.add_view(PendingRegistrationView(PendingRegistration, db.session))
    admin.add_view(AccountTokenView(AccountToken, db.session))
    admin.add_view(EmailRequestView(EmailRequest, db.session))
    _models_registered = True


def setup_admin(app):
    register_model_views()
    admin.init_app(app)
