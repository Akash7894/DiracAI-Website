from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from account.activity import record_activity
from account.employee_models import DiracPulseSession


class Command(BaseCommand):
    help = "Record confirmed DiracPulse session expirations once."

    def handle(self, *args, **options):
        observed_at = timezone.now()
        count = 0
        while True:
            with transaction.atomic():
                sessions = list(
                    DiracPulseSession.objects.select_related("employee__user")
                    .select_for_update(of=("self",), skip_locked=True)
                    .filter(
                        expires_at__lte=observed_at,
                        revoked_at__isnull=True,
                        expiration_audited_at__isnull=True,
                    )
                    .order_by("expires_at", "pk")[:100]
                )
                if not sessions:
                    break
                for session in sessions:
                    record_activity(
                        None, "authentication", "session_expired",
                        actor=session.employee.user, correlation=str(session.pk),
                        changes={"expired_at": session.expires_at.isoformat()},
                    )
                DiracPulseSession.objects.filter(pk__in=[session.pk for session in sessions]).update(
                    expiration_audited_at=observed_at,
                )
                count += len(sessions)
        self.stdout.write(f"Recorded expirations for {count} employee sessions.")
