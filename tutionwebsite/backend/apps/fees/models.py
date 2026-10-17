from django.db import models
from django.conf import settings
from decimal import Decimal

class FeeStructure(models.Model):
    class_room = models.ForeignKey('academics.ClassRoom', on_delete=models.CASCADE, related_name='fee_structures')
    name = models.CharField(max_length=100) # e.g. Standard Monthly Tuition
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    frequency = models.CharField(max_length=20, default='MONTHLY')
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.class_room.name} - {self.name}: ₹{self.amount} ({self.frequency})"


class Invoice(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('PARTIALLY_PAID', 'Partially Paid'),
        ('PAID', 'Paid'),
        ('OVERDUE', 'Overdue'),
    ]

    invoice_number = models.CharField(max_length=50, unique=True, db_index=True)
    student = models.ForeignKey('students.StudentProfile', on_delete=models.CASCADE, related_name='invoices')
    period_month = models.CharField(max_length=50) # e.g. October 2026
    period_date = models.DateField()
    amount_due = models.DecimalField(max_digits=10, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-period_date', '-id']

    def __str__(self):
        return f"{self.invoice_number} - {self.student.roll_number} ({self.period_month}): ₹{self.amount_due} [{self.status}]"

    @property
    def balance_remaining(self):
        return max(Decimal('0.00'), self.amount_due - self.discount_amount - self.amount_paid)


class Payment(models.Model):
    PAYMENT_METHODS = [
        ('CASH', 'Cash'),
        ('UPI', 'UPI / QR Code'),
        ('BANK_TRANSFER', 'Bank Transfer / NEFT'),
        ('ONLINE', 'Online Payment Gateway'),
        ('CHEQUE', 'Cheque'),
    ]
    STATUS_CHOICES = [
        ('PAID', 'Paid / Completed'),
        ('PENDING', 'Pending'),
        ('FAILED', 'Failed'),
        ('REFUNDED', 'Refunded'),
    ]

    payment_reference = models.CharField(max_length=60, unique=True, db_index=True)
    receipt_number = models.CharField(max_length=60, unique=True, db_index=True)
    student = models.ForeignKey('students.StudentProfile', on_delete=models.CASCADE, related_name='payments')
    invoice = models.ForeignKey(Invoice, on_delete=models.SET_NULL, null=True, blank=True, related_name='payments')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_date = models.DateField()
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHODS, default='CASH')
    transaction_id = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PAID')
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    remarks = models.CharField(max_length=255, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-payment_date', '-id']

    def __str__(self):
        return f"{self.receipt_number} - {self.student.roll_number}: ₹{self.amount} via {self.payment_method}"


class PaymentAllocation(models.Model):
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='allocations')
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='allocations')
    month_covered = models.CharField(max_length=50) # e.g. October 2026
    allocated_amount = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return f"{self.payment.receipt_number} -> {self.month_covered}: ₹{self.allocated_amount}"
