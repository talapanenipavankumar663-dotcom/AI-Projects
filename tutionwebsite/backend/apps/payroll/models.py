from django.db import models
from django.conf import settings
from decimal import Decimal

class SalaryStructure(models.Model):
    SALARY_TYPES = [
        ('MONTHLY_FIXED', 'Monthly Fixed Salary'),
        ('PER_SESSION', 'Per Session / Class'),
        ('HOURLY', 'Hourly Rate'),
    ]

    teacher = models.OneToOneField('teachers.TeacherProfile', on_delete=models.CASCADE, related_name='salary_structure')
    salary_type = models.CharField(max_length=20, choices=SALARY_TYPES, default='MONTHLY_FIXED')
    base_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('20000.00'))
    effective_date = models.DateField(auto_now_add=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.teacher.teacher_id} - {self.salary_type}: ₹{self.base_amount}"


class PayrollRecord(models.Model):
    STATUS_CHOICES = [
        ('DRAFT', 'Draft / Review'),
        ('APPROVED', 'Approved by Admin'),
        ('PAID', 'Disbursed / Paid'),
    ]

    payroll_reference = models.CharField(max_length=60, unique=True, db_index=True)
    teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.CASCADE, related_name='payroll_records')
    pay_period = models.CharField(max_length=50) # e.g. October 2026
    month = models.PositiveSmallIntegerField(default=10)
    year = models.PositiveSmallIntegerField(default=2026)
    base_salary = models.DecimalField(max_digits=10, decimal_places=2)
    working_days = models.PositiveIntegerField(default=26)
    present_days = models.PositiveIntegerField(default=26)
    absent_days = models.PositiveIntegerField(default=0)
    approved_paid_leave = models.PositiveIntegerField(default=0)
    approved_unpaid_leave = models.PositiveIntegerField(default=0)
    completed_sessions = models.PositiveIntegerField(default=0)
    bonuses_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    deductions_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    adjustments_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    net_calculated_salary = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')
    payment_date = models.DateField(null=True, blank=True)
    payment_reference = models.CharField(max_length=100, blank=True, null=True)
    approved_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-year', '-month', 'teacher__teacher_id']
        unique_together = ('teacher', 'month', 'year')

    def __str__(self):
        return f"{self.payroll_reference} - {self.teacher.teacher_id} ({self.pay_period}): ₹{self.net_calculated_salary} [{self.status}]"
