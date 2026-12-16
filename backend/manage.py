#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import os
import sys
from pathlib import Path


def start_local_lan_server():
    """Route an explicitly opted-in bare runserver through the LAN launcher."""
    if sys.argv[1:] != ['runserver'] or os.environ['DJANGO_SETTINGS_MODULE'] != 'myproject.settings':
        return

    from dotenv import load_dotenv

    root = Path(__file__).resolve().parent
    load_dotenv(root / '.env', override=False)
    if os.environ.get('DIRACPULSE_LAN_RUNSERVER', '').lower() not in ('true', '1'):
        return
    if os.environ.get('DJANGO_DEBUG', 'True').lower() not in ('true', '1'):
        return

    launcher = root / 'scripts' / 'run_diracpulse_dev.sh'
    environment = {
        **os.environ,
        'DIRACPULSE_PYTHON': sys.executable,
        'DIRACPULSE_RUN_SETTINGS': 'myproject.settings',
    }
    os.execve(launcher, [str(launcher)], environment)


def main():
    """Run administrative tasks."""
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'myproject.settings')
    start_local_lan_server()
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)


if __name__ == '__main__':
    main()
