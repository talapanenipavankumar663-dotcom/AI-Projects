from django.core.management.base import BaseCommand
from apps.accounts.models import User, UserRole

class Command(BaseCommand):
    help = 'Create or update the initial Sri Pragna administrator account'

    def add_arguments(self, parser):
        parser.add_argument('--email', type=str, default='admin@sripragnatuition.com', help='Admin email address')
        parser.add_argument('--username', type=str, default='admin', help='Admin username')
        parser.add_argument('--password', type=str, default='SriPragnaAdmin@2026', help='Admin password')
        parser.add_argument('--first-name', type=str, default='Principal', help='First name')
        parser.add_argument('--last-name', type=str, default='Lekkala', help='Last name')

    def handle(self, *args, **options):
        email = options['email']
        username = options['username']
        password = options['password']
        first_name = options['first_name']
        last_name = options['last_name']

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                'username': username,
                'first_name': first_name,
                'last_name': last_name,
                'role': UserRole.ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'is_verified': True,
                'is_active': True,
            }
        )

        user.set_password(password)
        user.role = UserRole.ADMIN
        user.is_staff = True
        user.is_superuser = True
        user.is_verified = True
        user.is_active = True
        user.save()

        if created:
            self.stdout.write(self.style.SUCCESS(f"Successfully created administrator: {email}"))
        else:
            self.stdout.write(self.style.SUCCESS(f"Updated existing administrator: {email}"))
