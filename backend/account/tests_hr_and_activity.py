from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from io import StringIO
from threading import Barrier

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.db import close_old_connections, connection
from django.test import TransactionTestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from .employee_models import DiracPulseSession, EmployeeActivity, EmployeeProfile, LeaveRequest

User = get_user_model()


@override_settings(DEBUG=False, PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class HRAndActivityTests(TransactionTestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username="hr-test-admin", email="hr-test-admin@example.test",
            phoneno="9000000000", password="admin-fixture-pass",
        )
        self.admin.is_staff = True
        self.admin.save(update_fields=["is_staff"])
        self.client_admin = APIClient()
        self.client_admin.force_authenticate(self.admin)
        self.first = self.create_employee("ROLE001")
        self.second = self.create_employee("ROLE002")

    def create_employee(self, code):
        email = f"{code}@example.test"
        phone = f"9000000{code[-3:]}"
        user = User.objects.create_user(username=email, email=email, phoneno=phone, password="employee-fixture-pass")
        user.firstname = "Morgan"
        user.save(update_fields=["firstname"])
        return EmployeeProfile.objects.create(
            user=user, employee_id=code, phone=phone, status="active",
        )

    def assignment(self, employee):
        return f"/api/admin/hr-assignment/{employee.pk}/"

    def assign(self, employee, assigned=True):
        return self.client_admin.put(self.assignment(employee), {"assigned": assigned}, format="json")

    def login(self, employee):
        return APIClient().post("/api/employee/login/", {
            "login_id": employee.user.username, "password": "employee-fixture-pass",
        }, format="json")

    def test_assignment_states_and_revocation_for_existing_token(self):
        self.assertEqual(self.login(self.first).data["role"], "employee")
        self.assertEqual(self.assign(self.first).status_code, 200)
        self.assertTrue(self.client_admin.get(self.assignment(self.second)).data["occupied"])
        rows = self.client_admin.get("/api/employees/?nopaginate=true").data
        self.assertEqual([row["employee_id"] for row in rows if row["assigned_hr"]], ["ROLE001"])
        self.assertEqual(self.assign(self.second).status_code, 409)
        response = self.login(self.first)
        self.assertEqual(response.data["role"], "hr")
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        self.assertEqual(client.get("/api/dashboard-role/").data["role"], "hr")
        self.assertEqual(client.get("/api/employee-certificates/").status_code, 200)
        for url in ("/api/admin/activity/", self.assignment(self.first), "/api/admin/dashboard/"):
            self.assertEqual(client.get(url).status_code, 403, url)
        self.assertEqual(client.put(self.assignment(self.first), {"assigned": False}, format="json").status_code, 403)
        self.assertEqual(client.post("/api/projects/", {"title": "test"}, format="json").status_code, 403)
        self.assertEqual(client.get("/api/projects/new/").status_code, 403)
        self.assertEqual(APIClient().get("/api/employee-documents/").status_code, 403)
        self.assertEqual(client.post("/api/testimonials/", {}, format="json").status_code, 403)
        self.assertEqual(client.patch(f"/api/employees/{self.second.pk}/", {"is_staff": True}, format="json").status_code, 403)
        self.assertEqual(client.patch(f"/api/employees/{self.second.pk}/", {"designation": "Project Manager"}, format="json").status_code, 403)
        self.assertEqual(client.patch(f"/api/employees/{self.second.pk}/", {"location": "Office"}, format="json").status_code, 200)
        self.assertEqual(self.assign(self.first, False).status_code, 200)
        self.assertEqual(client.get("/api/dashboard-role/").data["role"], "employee")
        self.assertEqual(client.get("/api/employee-certificates/").status_code, 403)
        self.assertEqual(self.assign(self.second).status_code, 200)
        self.assertTrue(EmployeeActivity.objects.filter(activity_type="employees_updated", role="hr").exists())

    def test_assignment_eligibility_and_automatic_release(self):
        self.first.status = "inactive"
        self.first.save(update_fields=["status"])
        self.assertEqual(self.assign(self.first).status_code, 400)
        self.assertEqual(self.assign(self.second).status_code, 200)
        self.second.user.is_active = False
        self.second.user.save(update_fields=["is_active"])
        self.second.refresh_from_db()
        self.assertFalse(self.second.assigned_hr)
        self.first.status = "active"
        self.first.save(update_fields=["status"])
        self.assertEqual(self.assign(self.first).status_code, 200)
        self.first.status = "inactive"
        self.first.save(update_fields=["status"])
        self.first.refresh_from_db()
        self.assertFalse(self.first.assigned_hr)
        self.first.status = "active"
        self.first.save(update_fields=["status"])
        self.assertEqual(self.assign(self.first).status_code, 200)
        self.assertEqual(self.client_admin.delete(f"/api/employees/{self.first.pk}/").status_code, 204)
        self.second.user.is_active = True
        self.second.user.save(update_fields=["is_active"])
        self.assertEqual(self.assign(self.second).status_code, 200)

    def test_activity_read_only_filters_and_credentials(self):
        response = self.login(self.first)
        refresh = response.data["refresh"]
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        self.assertEqual(client.post("/api/logout/blacklist/", {"refresh_token": refresh}, format="json").status_code, 205)
        self.assertEqual(client.get("/api/admin/activity/").status_code, 403)
        for _ in range(26):
            EmployeeActivity.objects.create(
                actor=self.first.user, employee=self.first, employee_id_snapshot=self.first.employee_id,
                employee_name="Morgan", role="employee", module="attendance",
                activity_type="attendance_check_in", description="Checked in", activity_status="success",
            )
        filters = {
            "role": "employee", "module": "attendance", "search": "Morgan",
            "activity_type": "attendance_check_in", "activity_status": "success",
        }
        activities = EmployeeActivity.objects.filter(module="attendance")
        activities.update(created_at=timezone.now())
        expected_ids = list(activities.order_by("-pk").values_list("pk", flat=True))
        activities.filter(pk=expected_ids[-1]).update(created_at=timezone.now() + timedelta(seconds=1))
        expected_ids.insert(0, expected_ids.pop())
        for page, size in enumerate((10, 10, 6), start=1):
            with self.subTest(page=page):
                result = self.client_admin.get("/api/admin/activity/", {**filters, "page": page, "page_size": 100})
                self.assertEqual(result.status_code, 200)
                self.assertEqual(result.data["count"], 26)
                start = (page - 1) * 10
                self.assertEqual([event["id"] for event in result.data["results"]], expected_ids[start:start + size])
                self.assertEqual(bool(result.data["previous"]), page > 1)
                self.assertEqual(bool(result.data["next"]), page < 3)
        event_id = expected_ids[0]
        self.assertEqual(self.client_admin.get(f"/api/admin/activity/{event_id}/").status_code, 200)
        self.assertEqual(self.client_admin.delete(f"/api/admin/activity/{event_id}/").status_code, 405)
        auth_records = self.client_admin.get("/api/admin/activity/", {"module": "authentication"})
        self.assertEqual({event["activity_type"] for event in auth_records.data["results"]}, {"login", "logout"})
        self.assertNotIn(refresh, str(auth_records.data))
        self.assertNotIn("employee-fixture-pass", str(auth_records.data))

    def test_explicit_logout_and_session_expiration_have_distinct_events(self):
        expired = timezone.now() - timedelta(days=1)
        for revoked_at in (None, expired):
            DiracPulseSession.objects.create(
                employee=self.first, expires_at=expired, revoked_at=revoked_at,
            )
        call_command("log_expired_employee_sessions", stdout=StringIO())
        call_command("log_expired_employee_sessions", stdout=StringIO())
        events = EmployeeActivity.objects.filter(activity_type="session_expired")
        self.assertEqual(events.count(), 1)
        self.assertTrue(events.get().session_correlation)
        self.assertEqual(events.get().role, "employee")

    def test_hr_can_review_other_employees_leave_but_not_approve_own(self):
        self.assertEqual(self.assign(self.first).status_code, 200)
        client = APIClient()
        client.force_authenticate(self.first.user)
        today = timezone.localdate().isoformat()
        response = client.post("/api/leave-requests/", {
            "start_date": today, "end_date": today, "status": "approved",
        }, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "pending")
        request_id = response.data["id"]
        denied = client.patch(f"/api/leave-requests/{request_id}/", {"status": "approved"}, format="json")
        self.assertEqual(denied.status_code, 403)
        other = LeaveRequest.objects.create(employee=self.second, start_date=today, end_date=today)
        approved = client.patch(f"/api/leave-requests/{other.pk}/", {"status": "approved"}, format="json")
        self.assertEqual(approved.status_code, 200)
        event = EmployeeActivity.objects.get(module="leave", activity_type="leave_approved")
        self.assertEqual(event.role, "hr")
        self.assertEqual(event.changes, {"status": {"previous": "pending", "updated": "approved"}})

    def test_ticket_access_for_admin_hr_and_employee_logins(self):
        self.assertEqual(self.assign(self.first).status_code, 200)
        login = self.login(self.first)
        self.assertEqual(login.data["role"], "hr")
        hr = APIClient()
        hr.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        self.assertEqual(hr.get("/api/employees/me/").data["role"], "hr")
        for method, route in (
            ("get", "/api/employee-tickets/"),
            ("post", "/api/employee-tickets/"),
            ("get", "/api/employee-tickets/1/"),
            ("get", "/api/employee-tickets/stats/"),
            ("get", "/api/employee-tickets/1/comments/"),
            ("get", "/api/employee-ticket-comments/"),
            ("get", "/api/ticket-comments/"),
            ("delete", "/api/employee-ticket-comments/1/"),
            ("delete", "/api/employee-tickets/1/comments/1/"),
            ("post", "/api/employee-tickets/bulk-assign/"),
            ("post", "/api/employee-tickets/1/reassign/"),
            ("get", "/api/projects/1/tickets/"),
            ("get", "/api/private-projects/1/tickets/"),
        ):
            with self.subTest(method=method, route=route):
                self.assertEqual(getattr(hr, method)(route).status_code, 403)

        admin_login = APIClient().post("/api/token/", {
            "username": self.admin.username, "password": "admin-fixture-pass",
        }, format="json")
        admin = APIClient()
        admin.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_login.data['access']}")
        self.assertEqual(admin.get("/api/dashboard-role/").data["role"], "admin")
        self.assertEqual(admin.get("/api/employee-tickets/").status_code, 200)
        employee_login = self.login(self.second)
        employee = APIClient()
        employee.credentials(HTTP_AUTHORIZATION=f"Bearer {employee_login.data['access']}")
        self.assertEqual(employee.get("/api/employee-tickets/").status_code, 200)
        self.assertEqual(self.assign(self.first, False).status_code, 200)
        self.assertEqual(hr.get("/api/employee-tickets/").status_code, 200)

    def test_hr_employee_logout_is_audited_and_blacklists_refresh_token(self):
        self.assertEqual(self.assign(self.first).status_code, 200)
        client = APIClient()
        login = self.login(self.first)
        refresh = login.data["refresh"]
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        self.assertEqual(client.get("/api/dashboard-role/").data["role"], "hr")
        self.assertEqual(client.post(
            "/api/logout/blacklist/", {"refresh_token": refresh}, format="json",
        ).status_code, 205)
        event = EmployeeActivity.objects.get(activity_type="logout", actor=self.first.user)
        self.assertEqual(event.role, "hr")
        self.assertEqual(event.session_correlation, EmployeeActivity.objects.get(
            activity_type="login", actor=self.first.user,
        ).session_correlation)
        self.assertEqual(APIClient().post(
            "/api/token/refresh/", {"refresh": refresh}, format="json",
        ).status_code, 401)

    def test_simultaneous_assignments_have_one_winner(self):
        if connection.vendor != "postgresql":
            self.skipTest("Requires PostgreSQL row locks")
        barrier = Barrier(2)

        def assign(employee):
            close_old_connections()
            try:
                client = APIClient()
                client.force_authenticate(self.admin)
                barrier.wait(timeout=10)
                return client.put(self.assignment(employee), {"assigned": True}, format="json").status_code
            finally:
                close_old_connections()

        with ThreadPoolExecutor(max_workers=2) as executor:
            self.assertEqual(sorted(executor.map(assign, [self.first, self.second])), [200, 409])
        self.assertEqual(EmployeeProfile.objects.filter(assigned_hr=True).count(), 1)
