"""Record selected resolved operations without storing request or response bodies."""
from .activity import record_activity


MODULES = {
    "EmployeesAPI": "employees",
    "EmployeeDetailAPI": "employees",
    "EmployeeMeAPI": "employees",
    "UserProfileGETPUTView": "employees",
    "EmployeeSetPasswordAPI": "employees",
    "EmployeeRevokeMobileSessionsAPI": "employees",
    "EmployeeChangePasswordAPI": "employees",
    "AdminAttendanceCorrectionAPI": "attendance",
    "LeaveRequestsAPI": "leave",
    "LeaveRequestDetailAPI": "leave",
    "OvertimeRequestsAPI": "overtime",
    "OvertimeRequestDetailAPI": "overtime",
    "EmployeeDocumentsAPI": "documents",
    "EmployeeDocumentDetailAPI": "documents",
    "EmployeeCertificateAPI": "certificates",
    "ProjectAPI": "projects",
    "ProjectMembershipsAPI": "projects",
    "ProjectMembershipDetailAPI": "projects",
    "EmployeeProjectsAPI": "projects",
    "ProjectTicketsAPI": "projects",
    "DailyReportsAPI": "reports",
    "DailyReportDetailAPI": "reports",
    "BlogAdminViewSet": "website",
    "BlogCategoryAdminViewSet": "website",
    "BlogCommentAdminViewSet": "website",
    "TeamMemberViewSet": "website",
    "ContactInquiryAdminAPI": "website",
    "ContactInquiryReplyAPI": "website",
}
METHOD_ACTIONS = {"POST": "created", "PUT": "updated", "PATCH": "updated", "DELETE": "deleted"}


class EmployeeActivityMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        match = getattr(request, "resolver_match", None)
        action = METHOD_ACTIONS.get(request.method)
        if not match or not action:
            return response

        view = getattr(match.func, "cls", None)
        name = view.__name__ if view else ""
        event = getattr(request, "employee_auth_event", None)
        code = response.status_code
        data = getattr(response, "data", None)
        if isinstance(data, dict) and data.get("success") is False:
            code = data.get("original_status", code)
        succeeded = 200 <= code < 300
        if event:
            activity, actor = event
            record_activity(
                request, "authentication", activity, actor=actor, succeeded=succeeded,
                correlation=getattr(request, "employee_audit_correlation", None),
            )
            return response

        module = MODULES.get(name)
        if name.startswith("PrivateProject"):
            module = "projects"
        if name.startswith("EmployeeTicket"):
            module = "tickets"
        if module and succeeded and getattr(getattr(request, "user", None), "is_authenticated", False):
            entity_id = match.kwargs.get("pk") or match.kwargs.get("check_in_id")
            if entity_id is None and isinstance(data, dict):
                entity_id = data.get("id")
            if name == "LeaveRequestDetailAPI" and isinstance(data, dict):
                action = {"approved": "approved", "rejected": "rejected"}.get(data.get("status"), action)
            record_activity(
                request, module, f"{module}_{action}", entity_id=entity_id,
                changes=getattr(request, "employee_audit_changes", None),
            )
        return response
