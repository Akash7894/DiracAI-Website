"""Persist a minimal audit event built from authenticated server-side context."""
from django.contrib.auth.signals import user_logged_in, user_logged_out
from django.core.exceptions import ValidationError
from django.core.validators import validate_ipv46_address
from django.dispatch import receiver
from django.utils.crypto import salted_hmac

from .employee_models import EmployeeActivity, User
from .hr_access import account_role


REQUEST_ACTOR = object()


def record_activity(request, module, activity_type, *, actor=REQUEST_ACTOR, entity_id="", changes=None, succeeded=True, correlation=None):
    actor = getattr(request, "user", None) if actor is REQUEST_ACTOR else actor
    if getattr(actor, "is_authenticated", False) and not isinstance(actor, User):
        return
    actor = actor if isinstance(actor, User) else None
    employee = getattr(actor, "employee_profile", None)
    metadata = request.META if request is not None else {}
    address = metadata.get("REMOTE_ADDR")
    if address:
        try:
            validate_ipv46_address(address)
        except ValidationError:
            address = None
    token = getattr(request, "auth", None)
    session = getattr(request, "session", None)
    if not correlation and hasattr(token, "get"):
        correlation = token.get("diracpulse_session") or token.get("audit_session")
    correlation = correlation or getattr(session, "session_key", None)
    EmployeeActivity.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        employee=employee,
        employee_id_snapshot=employee.employee_id if employee else "",
        employee_name=(f"{actor.firstname} {actor.lastname}".strip() or employee.employee_id) if employee else "",
        role=account_role(actor),
        module=module,
        activity_type=activity_type,
        description=activity_type.replace("_", " ").capitalize(),
        entity_id=str(entity_id or ""),
        changes=changes or {},
        ip_address=address,
        device=metadata.get("HTTP_USER_AGENT", "")[:256],
        session_correlation=salted_hmac("employee-audit", correlation).hexdigest() if correlation else "",
        activity_status="success" if succeeded else "failure",
    )


@receiver(user_logged_in)
def record_django_session_login(sender, request, user, **kwargs):
    record_activity(request, "authentication", "login", actor=user)


@receiver(user_logged_out)
def record_django_session_logout(sender, request, user, **kwargs):
    if user is not None:
        record_activity(request, "authentication", "logout", actor=user)
