from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils.translation import gettext_lazy as _

class UserRole(models.TextChoices):
    ADMIN = 'ADMIN', _('Administrator / Owner')
    TEACHER = 'TEACHER', _('Teacher')
    STUDENT = 'STUDENT', _('Student')
    PARENT = 'PARENT', _('Parent / Guardian')

class User(AbstractUser):
    email = models.EmailField(_('email address'), unique=True)
    role = models.CharField(max_length=20, choices=UserRole.choices, default=UserRole.STUDENT)
    phone = models.CharField(max_length=20, blank=True, null=True)
    is_verified = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'first_name', 'last_name']

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.role})"

    @property
    def is_admin_or_owner(self):
        return self.role == UserRole.ADMIN or self.is_superuser

    @property
    def is_teacher_user(self):
        return self.role == UserRole.TEACHER

    @property
    def is_student_user(self):
        return self.role == UserRole.STUDENT

    @property
    def is_parent_user(self):
        return self.role == UserRole.PARENT


class CenterSettings(models.Model):
    center_name = models.CharField(max_length=200, default='Sri Pragna Tuition Center')
    tagline = models.CharField(max_length=255, default='Learn with Confidence. Grow with Knowledge. Succeed with Sri Pragna.')
    motivational_quote = models.TextField(default='Education is not just about marks; it is about building knowledge, confidence, character, and a brighter future.')
    established_year = models.PositiveIntegerField(default=2025)
    founder_name = models.CharField(max_length=150, default='Lekkala Venkateshulu')
    founder_qualification = models.CharField(max_length=100, default='M.A., B.Ed.')
    founder_experience = models.CharField(max_length=100, default='20 years')
    location_address = models.TextField(default='Near Sai Baba Temple, JNTUA Main Gate, Ananthapur, Andhra Pradesh, India')
    contact_phone = models.CharField(max_length=30, default='+91 94400 00000')
    contact_email = models.EmailField(default='contact@sripragnatuition.com')
    opening_hours = models.CharField(max_length=150, default='Monday to Sunday: 5:00 PM – 9:30 PM')
    appointment_hours = models.CharField(max_length=150, default='Monday to Sunday: 5:30 PM – 9:30 PM')
    maps_embed_url = models.TextField(blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Center Settings'
        verbose_name_plural = 'Center Settings'

    def __str__(self):
        return self.center_name


class AuditLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_logs')
    action = models.CharField(max_length=100)
    resource_type = models.CharField(max_length=100)
    resource_id = models.CharField(max_length=100, blank=True, null=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    details = models.TextField(blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"[{self.timestamp:%Y-%m-%d %H:%M}] {self.user} - {self.action} on {self.resource_type}"
