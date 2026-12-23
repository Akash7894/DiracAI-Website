from django.db import IntegrityError, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .employee_models import EmployeeActivity, EmployeeProfile
from rest_framework.authentication import SessionAuthentication

from .activity import record_activity
from .authentication import QuietJWTAuthentication
from .hr_access import IsAdministrator, account_role, is_administrator


class DashboardRoleAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"role": account_role(request.user)}, headers={"Cache-Control": "no-store"})


class HRAssignmentAPI(APIView):
    permission_classes = [IsAdministrator]
    authentication_classes = [QuietJWTAuthentication, SessionAuthentication]

    def get(self, request, pk):
        employee = get_object_or_404(EmployeeProfile.objects.select_related("user"), pk=pk)
        return Response(self.assignment(employee), headers={"Cache-Control": "no-store"})

    @staticmethod
    def assignment(employee):
        holder = EmployeeProfile.objects.filter(assigned_hr=True, user__is_active=True).values_list("pk", flat=True).first()
        return {
            "assigned": holder == employee.pk,
            "occupied": holder is not None and holder != employee.pk,
            "eligible": employee.status == "active" and employee.user.is_active and not is_administrator(employee.user),
        }

    def put(self, request, pk):
        assigned = request.data.get("assigned")
        if type(assigned) is not bool:
            return Response({"detail": "Provide a boolean assignment state."}, status=400)
        try:
            with transaction.atomic():
                employee = get_object_or_404(
                    EmployeeProfile.objects.select_related("user").select_for_update(), pk=pk
                )
                if assigned:
                    EmployeeProfile.objects.filter(assigned_hr=True).filter(
                        Q(user__is_active=False) | Q(user__is_staff=True) | Q(user__is_superuser=True) | Q(user__is_admin=True)
                    ).update(assigned_hr=False)
                    employee.refresh_from_db(fields=["assigned_hr"])
                state = self.assignment(employee)
                if assigned and not state["eligible"]:
                    return Response({"detail": "Select an active employee account."}, status=400)
                if assigned and state["occupied"]:
                    return Response({"detail": "Another employee already holds the HR role."}, status=409)
                if assigned != employee.assigned_hr:
                    EmployeeProfile.objects.filter(pk=pk).update(assigned_hr=assigned)
                    record_activity(
                        request, "employees", "hr_assigned" if assigned else "hr_revoked",
                        entity_id=pk, changes={"assigned_hr": {"previous": not assigned, "updated": assigned}},
                    )
                return Response(self.assignment(employee))
        except IntegrityError as error:
            diagnostic = getattr(error.__cause__, "diag", None)
            if getattr(diagnostic, "constraint_name", None) != "account_single_hr":
                raise
            return Response({"detail": "Another employee already holds the HR role."}, status=409)


class ActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = EmployeeActivity
        fields = "__all__"


class ActivityInfoAPI(APIView):
    permission_classes = [IsAdministrator]

    def get(self, request, pk=None):
        if pk is not None:
            return Response(ActivitySerializer(get_object_or_404(EmployeeActivity, pk=pk)).data)
        records = EmployeeActivity.objects.all()
        search = request.query_params.get("search", "").strip()
        if search:
            records = records.filter(Q(employee_name__icontains=search) | Q(employee_id_snapshot__icontains=search))
        for field in ("role", "module", "activity_type", "activity_status"):
            value = request.query_params.get(field)
            if value:
                records = records.filter(**{field: value})
        for parameter, lookup in (("from", "gte"), ("to", "lte")):
            value = request.query_params.get(parameter)
            if value:
                date = serializers.DateField().run_validation(value)
                records = records.filter(**{f"created_at__date__{lookup}": date})
        paginator = PageNumberPagination()
        paginator.page_size = 10
        page = paginator.paginate_queryset(records, request, view=self)
        return paginator.get_paginated_response(ActivitySerializer(page, many=True).data)
