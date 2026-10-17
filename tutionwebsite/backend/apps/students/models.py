from django.db import models
from django.conf import settings
from datetime import datetime

class GenderChoices(models.TextChoices):
    MALE = 'MALE', 'Male'
    FEMALE = 'FEMALE', 'Female'
    PREFER_NOT_TO_SAY = 'PREFER_NOT_TO_SAY', 'Prefer not to say'

class EnrollmentStatus(models.TextChoices):
    ACTIVE = 'ACTIVE', 'Active'
    INACTIVE = 'INACTIVE', 'Inactive'
    TRANSFERRED = 'TRANSFERRED', 'Transferred'
    COMPLETED = 'COMPLETED', 'Completed'

class StudentProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='student_profile', null=True, blank=True)
    roll_number = models.CharField(max_length=30, unique=True, db_index=True) # e.g. SP2026-001
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=20, choices=GenderChoices.choices, default=GenderChoices.PREFER_NOT_TO_SAY)
    grade_level = models.ForeignKey('academics.ClassRoom', on_delete=models.PROTECT, related_name='students')
    parent_name = models.CharField(max_length=150)
    parent_phone = models.CharField(max_length=25)
    parent_email = models.EmailField(blank=True, null=True)
    address = models.TextField()
    admission_date = models.DateField(default=datetime.now)
    enrollment_status = models.CharField(max_length=20, choices=EnrollmentStatus.choices, default=EnrollmentStatus.ACTIVE)
    assigned_teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_students')
    agreed_monthly_fee = models.DecimalField(max_digits=10, decimal_places=2, default=1500.00)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['grade_level__grade_number', 'roll_number']

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.roll_number}) - {self.grade_level.name}"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"


class EnrollmentApplication(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending Review'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
        ('NEEDS_INFO', 'Needs Additional Information'),
    ]

    application_number = models.CharField(max_length=40, unique=True)
    parent_name = models.CharField(max_length=150)
    student_name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=25)
    gender = models.CharField(max_length=20, choices=GenderChoices.choices, default=GenderChoices.PREFER_NOT_TO_SAY)
    grade_requested = models.PositiveSmallIntegerField(default=1) # 1 to 10
    student_age = models.PositiveSmallIntegerField(default=10)
    address = models.TextField()
    previous_school = models.CharField(max_length=200, blank=True, null=True)
    reason_for_joining = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    admin_notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.application_number} - {self.student_name} (Class {self.grade_requested})"
