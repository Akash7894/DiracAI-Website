"""Company Management access uses the existing authenticated account."""
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission, SAFE_METHODS


def is_administrator(user):
    return bool(user and user.is_authenticated and getattr(user, "is_active", False) and (
        getattr(user, "is_admin", False) or getattr(user, "is_staff", False) or getattr(user, "is_superuser", False)
    ))


def is_hr(user):
    if not user or not user.is_authenticated or not getattr(user, "is_active", False) or is_administrator(user):
        return False
    from .employee_models import EmployeeProfile

    return EmployeeProfile.objects.filter(user=user, status="active", assigned_hr=True).exists()


def can_manage_company(user):
    return is_administrator(user) or is_hr(user)


def account_role(user):
    if is_administrator(user):
        return "admin"
    if is_hr(user):
        return "hr"
    if user and user.is_authenticated and hasattr(user, "employee_profile"):
        return "employee"
    return "user" if user and user.is_authenticated else "anonymous"


class IsAdministrator(BasePermission):
    def has_permission(self, request, view):
        return is_administrator(request.user)


class AdministratorContentWrites:
    """Keep public reads and require existing administrator status for content writes."""

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if request.method not in SAFE_METHODS and not is_administrator(request.user):
            raise PermissionDenied("Administrator access is required.")


class RestrictTicketAccess:
    """Require authentication and preserve existing ticket permissions for non-HR users."""

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if not request.user.is_authenticated or is_hr(request.user):
            raise PermissionDenied("Ticket access is restricted.")
