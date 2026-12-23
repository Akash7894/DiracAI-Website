from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, time, timedelta, timezone as utc_timezone
from io import BytesIO
from threading import Barrier
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection, connections
from django.test import TestCase, TransactionTestCase, override_settings
from PIL import Image
from django.utils import timezone
from rest_framework.test import APIClient

from account.employee_models import AttendanceCheckoutCorrection, AttendancePunch, EmployeeProfile, LeaveRequest, OfficeLocation


User = get_user_model()


class AttendanceLifecycleTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='attendance-user', email='attendance@example.com', phoneno='9000001001', password='employee-password')
        self.employee = EmployeeProfile.objects.create(user=self.user, employee_id='DIATT001', phone='9000001001', status='active')
        self.client.force_authenticate(self.user)
        OfficeLocation.objects.create(latitude=12.9716, longitude=77.5946, radius_meters=5000)

    @property
    def location(self):
        return {'latitude': 12.9716, 'longitude': 77.5946, 'accuracy': 12.5,
                'location_capture_timestamp': timezone.now().timestamp() * 1000}

    @patch('account.attendance_views.timezone.now', return_value=datetime.fromisoformat('2026-11-25T09:00:00+05:30'))
    def test_checkin_checkout_history_summary_and_duplicate_protection(self, clock):
        captured = clock.return_value
        checkin_payload = dict(self.location, location_capture_timestamp=captured.timestamp() * 1000)
        first = self.client.post('/api/attendance/check-in/', checkin_payload, format='json')
        self.assertEqual(first.status_code, 201)
        self.assertEqual(AttendancePunch.objects.filter(employee=self.employee).count(), 1)
        checkin = AttendancePunch.objects.get(employee=self.employee, punch_type='in')
        self.assertAlmostEqual(float(checkin.lat), self.location['latitude'])
        self.assertAlmostEqual(checkin.location_captured_at.timestamp(), captured.timestamp(), delta=0.01)
        self.assertEqual(self.client.post('/api/attendance/check-in/', self.location, format='json').status_code, 409)
        now = timezone.now()
        checkout_at = now + timedelta(hours=8)
        checkout_payload = dict(self.location, latitude=12.99, longitude=77.61, accuracy=8.0, location_capture_timestamp=checkout_at.timestamp() * 1000)
        with patch('account.attendance_views.timezone.now', return_value=checkout_at):
            out = self.client.post('/api/attendance/check-out/', checkout_payload, format='json')
        self.assertEqual(out.status_code, 201)
        self.assertEqual(AttendancePunch.objects.filter(employee=self.employee).count(), 2)
        checkout = AttendancePunch.objects.get(employee=self.employee, punch_type='out')
        self.assertAlmostEqual(float(checkout.lat), 12.99)
        self.assertNotEqual(checkin.lat, checkout.lat)
        self.assertAlmostEqual(checkout.accuracy, 8.0)
        self.assertEqual(self.client.post('/api/attendance/check-out/', self.location, format='json').status_code, 409)
        today = self.client.get('/api/attendance/today/')
        self.assertEqual(today.status_code, 200)
        self.assertTrue(today.data['check_in'])
        self.assertTrue(today.data['check_out'])
        history = self.client.get('/api/attendance/history/?period=day')
        self.assertEqual(history.status_code, 200)
        self.assertTrue(history.data['results']['results'])
        summary = self.client.get('/api/attendance/summary/?period=month')
        self.assertEqual(summary.status_code, 200)
        self.assertEqual(summary.data['present_days'], 1)

    def test_checkout_without_checkin_and_invalid_location_fail(self):
        self.assertEqual(self.client.post('/api/attendance/check-out/', self.location, format='json').status_code, 409)
        bad = dict(self.location, accuracy=150)
        response = self.client.post('/api/attendance/check-in/', bad, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertEqual(AttendancePunch.objects.count(), 0)

    @patch('account.attendance_views.timezone.now', return_value=datetime.fromisoformat('2026-11-25T09:00:00+05:30'))
    def test_legacy_location_outside_office_is_accepted(self, clock):
        response = self.client.post('/api/attendance/check-in/', dict(self.location, latitude=0), format='json')
        self.assertEqual(response.status_code, 201)
        self.assertIsNone(AttendancePunch.objects.get().distance_from_office)

    def test_missing_fields_are_rejected(self):
        for key in self.location:
            payload = self.location
            del payload[key]
            with self.subTest(key=key):
                response = self.client.post('/api/attendance/check-in/', payload, format='json')
                self.assertEqual(response.status_code, 400)

    def test_legacy_history_without_capture_time(self):
        instant = datetime.fromisoformat('2026-11-25T09:00:00+05:30')
        AttendancePunch.objects.create(employee=self.employee, punch_type='in', timestamp=instant,
                                       date=instant.date(), accuracy=49, distance_from_office=123)
        with patch('account.attendance_views.timezone.now', return_value=instant):
            response = self.client.get('/api/attendance/history/?period=day&date=2026-11-25')
        punch = response.data['results']['results'][0]['check_in']
        self.assertEqual(punch['location_capture_timestamp'], instant)
        self.assertEqual(punch['accuracy'], 49)
        self.assertFalse(punch['has_selfie'])

    def test_invalid_location_fields(self):
        for field, values in {
            'latitude': [91, -91, 'NaN', None, True, 'bad'], 'longitude': [181, -181, 'inf', None],
            'accuracy': [0, -1, 30.01, 'NaN'], 'location_capture_timestamp': [None, 'inf', 'bad'],
        }.items():
            for value in values:
                with self.subTest(field=field, value=value):
                    payload = self.location
                    payload[field] = value
                    self.assertEqual(self.client.post('/api/attendance/check-in/', payload, format='json').status_code, 400)
        self.assertFalse(AttendancePunch.objects.exists())

    def test_employee_cannot_access_admin_records(self):
        self.assertEqual(self.client.get('/api/admin/attendance/').status_code, 403)

    def test_unauthenticated_request_is_rejected(self):
        self.client.force_authenticate(user=None)
        self.assertIn(self.client.get('/api/attendance/today/').status_code, (401, 403))

    def test_missing_checkout_preserves_completed_session_and_allows_next_day_checkin(self):
        morning = datetime.fromisoformat('2026-11-25T09:00:00+05:30')
        day = morning.date()
        last_second = datetime.fromisoformat('2026-11-25T23:59:59+05:30')
        with patch('account.attendance_views.timezone.now') as clock:
            for action, hour in [('check-in', 9), ('check-out', 11), ('check-in', 13)]:
                clock.return_value = morning.replace(hour=hour)
                self.assertEqual(self.client.post(f'/api/attendance/{action}/', self.location, format='json').status_code, 201)
            clock.return_value = last_second
            active = self.client.get('/api/attendance/today/').data
            self.assertEqual(active['status'], 'checked_in')
            clock.return_value = last_second + timedelta(seconds=1)
            self.assertNotIn('active_record', self.client.get('/api/attendance/today/').data)
            self.assertEqual(self.client.post('/api/attendance/check-out/', self.location, format='json').status_code, 409)
            result = self.client.get(f'/api/attendance/history/?period=custom&start_date={day}&end_date={day}')
            record = result.data['results']['results'][0]
            self.assertEqual(record['status'], 'missing_checkout')
            self.assertEqual([session['status'] for session in record['sessions']], ['checked_out', 'missing_checkout'])
            missing = record['sessions'][1]
            self.assertEqual(missing['check_in']['timestamp'], morning.replace(hour=13))
            self.assertIsNone(missing['check_out'])
            self.assertIsNone(record['open_session'])
            self.assertEqual(record['working_seconds'], 7200)
            self.assertEqual(AttendancePunch.objects.filter(punch_type='out').count(), 1)
            self.assertEqual(self.client.post('/api/attendance/check-in/', self.location, format='json').status_code, 201)

    @override_settings(ATTENDANCE_DAILY_CUTOFF_IST=time(18, 0, 30))
    def test_custom_cutoff_is_stored_and_survives_policy_changes(self):
        day = datetime.fromisoformat('2026-11-25T12:00:00+05:30')
        last_second = day.replace(hour=18, second=30)
        with patch('account.attendance_views.timezone.now') as clock:
            clock.return_value = day
            self.assertEqual(self.client.post('/api/attendance/check-in/', self.location, format='json').status_code, 201)
            with override_settings(ATTENDANCE_DAILY_CUTOFF_IST=time(23, 59, 59)):
                clock.return_value = last_second
                self.assertEqual(self.client.get('/api/attendance/today/').data['status'], 'checked_in')
                clock.return_value += timedelta(seconds=1)
                record = self.client.get('/api/attendance/today/').data
                self.assertEqual(record['status'], 'missing_checkout')
                self.assertEqual(record['sessions'][0]['checkout_deadline'], clock.return_value)
            self.assertEqual(self.client.post('/api/attendance/check-in/', self.location, format='json').status_code, 409)

    def test_admin_filters_and_audits_correction_visible_to_employee(self):
        day = datetime.fromisoformat('2026-11-25T09:00:00+05:30')
        admin = User.objects.create_superuser('cutoff-admin', 'cutoff-admin@example.com', '9000001020', 'password')
        admin_client = APIClient()
        admin_client.force_authenticate(admin)
        checkin = AttendancePunch.objects.create(
            employee=self.employee, punch_type='in', timestamp=day, date=day.date(), work_mode='on_site',
            lat=12.9, lng=77.5, accuracy=10, address='Office', selfie=b'actual check-in selfie',
        )
        endpoint = f'/api/admin/attendance/check-ins/{checkin.pk}/correct-check-out/'
        filter_url = f'/api/admin/attendance/?period=day&date={day.date()}'
        payload = {'checkout_at': day.replace(hour=17).isoformat(), 'reason': 'Verified the site departure log.'}
        with patch('account.attendance_views.timezone.now') as clock:
            clock.return_value = day.replace(hour=18)
            self.assertFalse(admin_client.get(f'{filter_url}&missing_checkout=true').data['results']['results'])
            self.assertEqual(admin_client.post(endpoint, payload, format='json').status_code, 409)
            clock.return_value = day + timedelta(days=1)
            self.assertEqual(self.client.post(endpoint, payload, format='json').status_code, 403)
            for query in ('missing_checkout=true', 'status=missing_checkout'):
                row = admin_client.get(f'{filter_url}&{query}').data['results']['results'][0]
                self.assertEqual(row['status'], 'missing_checkout')
                self.assertEqual(row['sessions'][0]['check_in']['location'], 'Office')
            self.assertEqual(admin_client.post(endpoint, {**payload, 'reason': ' '}, format='json').status_code, 400)
            self.assertEqual(admin_client.post(endpoint, {**payload, 'checkout_at': clock.return_value.isoformat()}, format='json').status_code, 400)
            corrected = admin_client.post(endpoint, payload, format='json')
            self.assertEqual(corrected.status_code, 201, corrected.data)
            self.assertEqual(admin_client.post(endpoint, payload, format='json').status_code, 409)
            self.assertFalse(admin_client.get(f'{filter_url}&status=missing_checkout').data['results']['results'])
            audit = AttendanceCheckoutCorrection.objects.get()
            self.assertEqual(audit.administrator, admin)
            self.assertEqual(audit.corrected_at, clock.return_value)
            self.assertEqual(corrected.data['sessions'][0]['correction']['reason'], payload['reason'])
            self.assertIsNone(audit.checkout.selfie)
            self.assertIsNone(audit.checkout.lat)
            mobile = self.client.get(f'/api/attendance/history/?period=day&date={day.date()}')
            row = mobile.data['results']['results'][0]
            self.assertEqual(row['status'], 'present')
            self.assertEqual(row['working_seconds'], 8 * 3600)
            self.assertTrue(row['sessions'][0]['check_out']['corrected'])
            self.assertFalse(row['sessions'][0]['check_out']['has_selfie'])
            self.assertNotIn('correction', row['sessions'][0])
            photo = self.client.get(f'/api/attendance/punches/{checkin.pk}/selfie/')
            self.assertEqual(photo.content, b'actual check-in selfie')


class AdminAttendanceAccessTests(TestCase):
    def test_admin_can_view_employee_attendance(self):
        admin = User.objects.create_superuser(username='attendance-admin', email='attendance-admin@example.com', phoneno='9000001002', password='admin-password')
        user = User.objects.create_user(username='attendance-user2', email='attendance2@example.com', phoneno='9000001003', password='employee-password')
        employee = EmployeeProfile.objects.create(user=user, employee_id='DIATT002', phone='9000001003', status='active')
        now = timezone.now()
        AttendancePunch.objects.create(employee=employee, employee_code=employee.employee_id, punch_type='in', timestamp=now, date=now.astimezone(ZoneInfo('Asia/Kolkata')).date(), lat=12.9, lng=77.5, accuracy=10)
        client = APIClient()
        client.force_authenticate(admin)
        response = client.get(f'/api/admin/attendance/employee/{employee.pk}/?period=day')
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['results']['results'][0]['check_in']['latitude'])


@override_settings(
    ATTENDANCE_DAILY_CUTOFF_IST=time(18),
    ATTENDANCE_HOLIDAYS_IST={date(2026, 11, 24)},
)
class AdminAttendanceConditionsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(User.objects.create_superuser(
            'attendance-filter-admin', 'attendance-filter-admin@example.com', '9000001021', 'password',
        ))
        self.day = date(2026, 11, 25)

    def employee(self, code, *, status='active', joined='2026-11-01'):
        user = User.objects.create_user(username=code, email=f'{code}@example.com', phoneno=None)
        User.objects.filter(pk=user.pk).update(date_joined=datetime.fromisoformat(f'{joined}T00:00:00+05:30'))
        return EmployeeProfile.objects.create(user=user, employee_id=code, status=status)

    def punch(self, employee, kind, clock, check_in=None):
        return AttendancePunch.objects.create(
            employee=employee, date=self.day, punch_type=kind, check_in=check_in,
            timestamp=datetime.fromisoformat(f'{self.day}T{clock}+05:30').astimezone(utc_timezone.utc),
            checkout_deadline=datetime.fromisoformat(f'{self.day}T18:00:01+05:30') if kind == 'in' else None,
        )

    def results(self, query):
        response = self.client.get(f'/api/admin/attendance/?{query}')
        self.assertEqual(response.status_code, 200, response.data)
        return response.data['results']

    @patch('account.attendance_views.timezone.now', return_value=datetime.fromisoformat('2026-11-25T18:00:01+05:30'))
    def test_first_checkin_and_or_filters_for_day_week_and_month(self, clock):
        on_time = self.employee('on-time')
        first = self.punch(on_time, 'in', '09:40:00')
        self.punch(on_time, 'out', '11:00:00', first)
        self.punch(on_time, 'in', '12:00:00')
        late = self.employee('late-complete')
        first = self.punch(late, 'in', '09:40:01')
        self.punch(late, 'out', '17:00:00', first)
        self.punch(self.employee('late-missing'), 'in', '10:00:00')
        self.employee('absent', joined=str(self.day))
        filters = {
            'late_arrivals=true': {'late-complete', 'late-missing'},
            'missing_checkout=true': {'on-time', 'late-missing'},
            'absent=true': {'absent'},
            'missing_checkout=true&late_arrivals=true&absent=true': {'on-time', 'late-complete', 'late-missing', 'absent'},
        }
        for period in (f'day&date={self.day}', f'week&date={self.day}', 'month&month=2026-11'):
            for condition, expected in filters.items():
                with self.subTest(period=period, condition=condition):
                    rows = self.results(f'period={period}&ordering=-date&{condition}')['results']
                    day_rows = [row['employee_id'] for row in rows if row['date'] == self.day.isoformat()]
                    self.assertCountEqual(day_rows, expected)
        rows = self.results(f'period=day&date={self.day}&status=present&late_arrivals=true')['results']
        self.assertEqual([row['employee_id'] for row in rows], ['late-complete'])
        rows = self.results(f'period=day&date={self.day}&search=late-missing')['results']
        self.assertTrue(rows[0]['late_arrival'])
        self.assertEqual(rows[0]['status'], 'missing_checkout')

    @patch('account.attendance_views.timezone.now', return_value=datetime.fromisoformat('2026-11-25T18:00:00+05:30'))
    def test_absence_requires_cutoff_and_eligible_workday(self, clock):
        active = self.employee('scheduled', joined='2026-11-20')
        self.employee('inactive', status='inactive')
        self.employee('future-hire', joined='2026-11-26')
        LeaveRequest.objects.create(
            employee=active, start_date=date(2026, 11, 23), end_date=date(2026, 11, 23), status='approved',
        )
        payload = self.results(f'period=day&date={self.day}')
        self.assertEqual([row['status'] for row in payload['results']], ['pending'])
        self.assertEqual(payload['summary']['absent'], 0)
        self.assertEqual(self.results(f'period=day&date={self.day}&absent=true')['results'], [])
        clock.return_value += timedelta(seconds=1)
        payload = self.results('period=custom&start_date=2026-11-19&end_date=2026-11-27&absent=true')
        self.assertCountEqual(
            [(row['employee_id'], row['date']) for row in payload['results']],
            [('scheduled', '2026-11-20'), ('scheduled', '2026-11-25')],
        )
        self.assertEqual(payload['summary']['absent'], 2)
        self.assertFalse(AttendancePunch.objects.exists())


class SharedAttendanceTests(TransactionTestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='shared-attendance', email='shared@example.com',
            phoneno='9000001004', password='employee-password',
        )
        self.employee = EmployeeProfile.objects.create(
            user=self.user, employee_id='DIATT004', phone='9000001004', status='active',
        )
        OfficeLocation.objects.create(
            name='Test office', latitude=12.9716, longitude=77.5946, radius_meters=100,
        )
        self.web = self.client_for(mobile=False)
        self.mobile = self.client_for(mobile=True)

    def client_for(self, mobile):
        client = APIClient()
        client.force_authenticate(self.user, {'diracpulse': True} if mobile else {})
        return client

    def punch(self, client, action, now, check_in_id=None, **fields):
        jpeg = BytesIO()
        Image.new('RGB', (4, 4)).save(jpeg, format='JPEG')
        payload = {
            'latitude': '12.9716', 'longitude': '77.5946', 'accuracy': '10',
            'work_mode': 'on_site', 'location_capture_timestamp': str(now.timestamp() * 1000),
            'selfie': SimpleUploadedFile('selfie.jpg', jpeg.getvalue(), content_type='image/jpeg'),
        }
        payload.update(fields)
        if check_in_id is not None:
            payload['check_in_id'] = str(check_in_id)
        return client.post(f'/api/attendance/{action}/', payload, format='multipart')

    @override_settings(ATTENDANCE_ALLOWED_MODES={'DIATT004': ('wfh',)})
    def test_employee_mode_restriction(self):
        now = timezone.now()
        for mode in ('client_site', 'on_site'):
            response = self.punch(self.mobile, 'check-in', now, work_mode=mode)
            self.assertEqual(response.status_code, 403)
            self.assertEqual(response.data['code'], 'work_mode_denied')
        self.assertFalse(AttendancePunch.objects.exists())

    def test_office_diagnostics_and_live_updates(self):
        from django.db import OperationalError

        url = '/api/attendance/office/'
        for change, code in [
            ({'latitude': 91}, 'invalid_office_coordinates'),
            ({'latitude': 0, 'radius_meters': 0}, 'invalid_office_radius'),
        ]:
            OfficeLocation.objects.update(**change)
            response = self.mobile.get(url)
            self.assertEqual(response.status_code, 503)
            self.assertEqual(response.data['code'], code)
        OfficeLocation.objects.update(radius_meters=55, address='')
        self.assertEqual(self.mobile.get(url).data['radiusMeters'], 55)
        with patch('account.attendance_views._office', side_effect=OperationalError('private')):
            response = self.mobile.get(url)
            self.assertEqual(response.status_code, 503)
            self.assertEqual(response.data['code'], 'attendance_database_unavailable')
            self.assertNotIn('private', str(response.data))

    def test_database_failure_during_punch_is_reported(self):
        from django.db import OperationalError

        now = datetime(2026, 11, 23, 4, tzinfo=utc_timezone.utc)
        with patch('account.attendance_views.timezone.now', return_value=now), \
                patch.object(AttendancePunch.objects, 'create', side_effect=OperationalError('private')):
            response = self.punch(self.mobile, 'check-in', now)
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.data['code'], 'attendance_database_unavailable')
        self.assertNotIn('private', str(response.data))
        self.assertFalse(AttendancePunch.objects.exists())

    def test_modes_without_office_and_exact_replay(self):
        OfficeLocation.objects.all().delete()
        start = datetime(2026, 11, 23, 4, tzinfo=utc_timezone.utc)
        modes = ('on_site', 'wfh', 'client_site')
        for index, mode in enumerate(modes):
            now = start + timedelta(hours=index)
            fix = now - timedelta(seconds=25)
            with patch('account.attendance_views.timezone.now', return_value=now):
                fields = dict(work_mode=mode, accuracy='30', address='Test city', idempotent_submission='1')
                for _ in range(2):
                    response = self.punch(self.mobile, 'check-in', fix, **fields)
                    self.assertEqual(response.status_code, 201, response.data)
                punch = response.data['punch']
                self.assertEqual(punch['location_capture_timestamp'], fix)
                self.assertEqual(punch['timestamp'], now)
                self.assertEqual(punch['location'], 'Test city')
                self.assertTrue(punch['has_selfie'])
            end = now + timedelta(minutes=30)
            with patch('account.attendance_views.timezone.now', return_value=end):
                response = self.punch(self.mobile, 'check-out', end, punch['id'], latitude='-45', **fields)
                self.assertEqual(response.status_code, 201, response.data)
                self.assertEqual(response.data['punch']['work_mode'], mode)
                self.assertEqual(float(response.data['punch']['latitude']), -45)
        self.assertEqual(AttendancePunch.objects.count(), 2 * len(modes))
        self.assertEqual(response.data['record']['working_seconds'], 3 * 1800)
        self.assertFalse(AttendancePunch.objects.filter(distance_from_office__isnull=False).exists())

    def test_future_stale_and_inactive(self):
        now = timezone.now()
        for delta in (10, -41):
            response = self.punch(self.mobile, 'check-in', now + timedelta(seconds=delta))
            self.assertEqual(response.status_code, 400)
        self.employee.status = 'inactive'
        self.employee.save(update_fields=['status'])
        self.assertEqual(self.punch(self.mobile, 'check-in', now).status_code, 403)

    def test_clients_share_punches_history_filters_and_admin_visibility(self):
        start = datetime(2026, 11, 23, 4, tzinfo=utc_timezone.utc)
        for check_in, check_out, day in (
            (self.web, self.mobile, start), (self.mobile, self.web, start + timedelta(days=1)),
        ):
            with patch('account.attendance_views.timezone.now', return_value=day):
                response = self.punch(check_in, 'check-in', day)
                self.assertEqual(response.status_code, 201, response.data)
                punch = response.data['record']['check_in']
                self.assertEqual(punch['timestamp'], day)
                current = check_out.get('/api/attendance/today/')
                self.assertEqual(current.data['active_record']['check_in']['id'], punch['id'])
            end = day + timedelta(hours=8)
            with patch('account.attendance_views.timezone.now', return_value=end):
                response = self.punch(check_out, 'check-out', end, punch['id'])
                self.assertEqual(response.status_code, 201, response.data)
                self.assertEqual(response.data['record']['working_seconds'], 8 * 3600)
                self.assertEqual(check_in.get('/api/attendance/today/').data['check_out']['timestamp'], end)
        self.assertEqual(AttendancePunch.objects.filter(employee=self.employee).count(), 4)

        admin = User.objects.create_superuser(
            username='shared-attendance-admin', email='shared-admin@example.com',
            phoneno='9000001005', password='admin-password',
        )
        admin_client = APIClient()
        admin_client.force_authenticate(admin)
        endpoint = f'/api/admin/attendance/employee/{self.employee.pk}/'
        self.assertEqual(self.web.get(endpoint).status_code, 403)
        with patch('account.attendance_views.timezone.now', return_value=end):
            for query, count in (
                ('period=day&date=2026-11-24', 1),
                ('period=week&date=2026-11-24', 2),
                ('period=month&month=2026-11', 2),
            ):
                with self.subTest(query=query):
                    admin_rows = admin_client.get(f'{endpoint}?{query}').data['results']['results']
                    own_rows = self.web.get(f'/api/attendance/history/?{query}').data['results']['results']
                    self.assertEqual(sum(bool(row['check_out']) for row in own_rows), count)
                    recorded = [row for row in admin_rows if row['check_out']]
                    self.assertEqual(len(recorded), count)
                    for row in recorded:
                        self.assertEqual(row['employee']['employee_id'], self.employee.employee_id)
                        self.assertIsNotNone(row['check_in']['latitude'])
                        self.assertIsNotNone(row['check_out']['latitude'])

    @override_settings(ATTENDANCE_DAILY_CUTOFF_IST=time(18), ATTENDANCE_ALLOWED_MODES={}, ATTENDANCE_HOLIDAYS_IST=set())
    def test_seven_day_punches_and_weekly_off_history(self):
        monday = datetime.fromisoformat('2026-11-23T09:00:00+05:30')
        User.objects.filter(pk=self.user.pk).update(date_joined=monday)
        admin = User.objects.create_superuser(
            'weekend-admin', 'weekend-admin@example.com', '9000001041', 'password',
        )
        hr = User.objects.create_user(username='weekend-hr', email='weekend-hr@example.com', phoneno=None)
        EmployeeProfile.objects.create(user=hr, employee_id='WEEKENDHR', status='active', assigned_hr=True)
        readers = [self.web, self.mobile]
        for reviewer in (admin, hr):
            client = APIClient()
            client.force_authenticate(reviewer)
            readers.append(client)

        for offset in range(7):
            day = monday + timedelta(days=offset)
            modes = ('on_site', 'wfh', 'client_site') if offset >= 5 else ('on_site',)
            for index, mode in enumerate(modes):
                with self.subTest(day=day.date(), mode=mode):
                    start = day + timedelta(hours=index * 2)
                    end = start + timedelta(hours=1)
                    check_in_client, check_out_client = (
                        (self.web, self.mobile) if (offset + index) % 2 == 0 else (self.mobile, self.web)
                    )
                    with patch('account.attendance_views.timezone.now', return_value=start):
                        response = self.punch(check_in_client, 'check-in', start, work_mode=mode)
                        self.assertEqual(response.status_code, 201, response.data)
                        self.assertEqual(response.data['record']['status'], 'checked_in')
                        check_in_id = response.data['punch']['id']
                    with patch('account.attendance_views.timezone.now', return_value=end):
                        response = self.punch(check_out_client, 'check-out', end, check_in_id, work_mode=mode)
                        self.assertEqual(response.status_code, 201, response.data)
                        self.assertEqual(response.data['punch']['work_mode'], mode)
                        self.assertEqual(response.data['record']['status'], 'present')

        next_sunday = monday + timedelta(days=13, hours=10)
        query = 'period=custom&start_date=2026-11-23&end_date=2026-12-06'
        with patch('account.attendance_views.timezone.now', return_value=next_sunday):
            for index, reader in enumerate(readers):
                endpoint = '/api/attendance/history/' if index < 2 else f'/api/admin/attendance/employee/{self.employee.pk}/'
                with self.subTest(reader=index):
                    response = reader.get(f'{endpoint}?{query}')
                    self.assertEqual(response.status_code, 200, response.data)
                    payload = response.data['results']
                    rows = {row['date']: row for row in payload['results']}
                    for offset in range(7):
                        row = rows[(monday + timedelta(days=offset)).date().isoformat()]
                        self.assertEqual(row['status'], 'present')
                        self.assertEqual(row['working_hours'], 3 if offset >= 5 else 1)
                    for day in ('2026-12-05', '2026-12-06'):
                        self.assertEqual(rows[day]['status'], 'weekly_off')
                        self.assertEqual(rows[day]['working_hours'], 0)
                    self.assertEqual(payload['summary']['working_hours'], 11)
                    if index < 2:
                        self.assertEqual(payload['summary']['weekly_off_days'], 2)
                        self.assertEqual(payload['summary']['absent_days'], 5)
                    else:
                        self.assertEqual(payload['summary']['absent'], 5)

    def test_simultaneous_web_and_mobile_check_ins_are_serialized(self):
        if connection.vendor != 'postgresql':
            self.skipTest('Requires PostgreSQL row-level locking.')
        ready = Barrier(2)
        now = timezone.now()

        def check_in(mobile):
            try:
                client = self.client_for(mobile)
                ready.wait(timeout=5)
                return self.punch(client, 'check-in', now).status_code
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(sorted(pool.map(check_in, (False, True))), [201, 409])
        self.assertEqual(AttendancePunch.objects.filter(employee=self.employee, punch_type='in').count(), 1)
