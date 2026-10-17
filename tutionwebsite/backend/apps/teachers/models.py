from django.db import models
from django.conf import settings

class SalaryType(models.TextChoices):
    MONTHLY_FIXED = 'MONTHLY_FIXED', 'Monthly Fixed Salary'
    PER_SESSION = 'PER_SESSION', 'Per Session / Class'
    HOURLY = 'HOURLY', 'Hourly Rate'

class EmploymentStatus(models.TextChoices):
    ACTIVE = 'ACTIVE', 'Active'
    ON_LEAVE = 'ON_LEAVE', 'On Leave'
    RESIGNED = 'RESIGNED', 'Resigned'
    TERMINATED = 'TERMINATED', 'Terminated'

class TeacherProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='teacher_profile')
    teacher_id = models.CharField(max_length=30, unique=True) # e.g. TCH-001
    qualification = models.CharField(max_length=150, default='B.Ed.')
    experience_years = models.PositiveIntegerField(default=5)
    specialized_subjects = models.CharField(max_length=255, blank=True, null=True)
    assigned_classes = models.ManyToManyField('academics.ClassRoom', blank=True, related_name='teachers')
    phone = models.CharField(max_length=25, blank=True, null=True)
    bio = models.TextField(blank=True, null=True)
    joining_date = models.DateField(auto_now_add=True)
    employment_status = models.CharField(max_length=20, choices=EmploymentStatus.choices, default=EmploymentStatus.ACTIVE)
    salary_type = models.CharField(max_length=20, choices=SalaryType.choices, default=SalaryType.MONTHLY_FIXED)
    salary_rate = models.DecimalField(max_digits=10, decimal_places=2, default=20000.00)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['teacher_id']

    def __str__(self):
        return f"{self.user.get_full_name() or self.user.username} ({self.teacher_id})"
