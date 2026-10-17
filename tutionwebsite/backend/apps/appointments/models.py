from django.db import models
from datetime import time

class AppointmentSlot(models.Model):
    slot_start = models.TimeField()
    slot_end = models.TimeField()
    max_capacity = models.PositiveSmallIntegerField(default=1)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['slot_start']
        unique_together = ('slot_start', 'slot_end')

    def __str__(self):
        return f"{self.slot_start.strftime('%I:%M %p')} – {self.slot_end.strftime('%I:%M %p')}"


class AppointmentStatus(models.TextChoices):
    PENDING = 'PENDING', 'Pending'
    CONFIRMED = 'CONFIRMED', 'Confirmed'
    RESCHEDULED = 'RESCHEDULED', 'Rescheduled'
    CANCELLED = 'CANCELLED', 'Cancelled'
    COMPLETED = 'COMPLETED', 'Completed'


class Appointment(models.Model):
    GENDER_CHOICES = [
        ('MALE', 'Male'),
        ('FEMALE', 'Female'),
        ('PREFER_NOT_TO_SAY', 'Prefer not to say'),
    ]

    reference_number = models.CharField(max_length=50, unique=True, db_index=True)
    parent_name = models.CharField(max_length=150)
    student_name = models.CharField(max_length=150)
    parent_email = models.EmailField()
    parent_phone = models.CharField(max_length=25)
    student_gender = models.CharField(max_length=25, choices=GENDER_CHOICES, default='PREFER_NOT_TO_SAY')
    class_to_join = models.PositiveSmallIntegerField(default=1) # Class 1 to 10
    student_age = models.PositiveSmallIntegerField(default=10)
    address = models.TextField()
    appointment_date = models.DateField(db_index=True)
    slot_start = models.TimeField()
    slot_end = models.TimeField()
    reason_or_doubt = models.TextField()
    additional_message = models.TextField(blank=True, null=True)
    privacy_consent = models.BooleanField(default=True)
    status = models.CharField(max_length=20, choices=AppointmentStatus.choices, default=AppointmentStatus.PENDING)
    admin_notes = models.TextField(blank=True, null=True)

    # 2-hour delayed email tracking
    delayed_email_scheduled = models.BooleanField(default=False)
    delayed_email_sent = models.BooleanField(default=False)
    delayed_email_task_id = models.CharField(max_length=150, blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-appointment_date', 'slot_start']

    def __str__(self):
        return f"{self.reference_number} - {self.parent_name} ({self.appointment_date} {self.slot_start}) [{self.status}]"

    @property
    def time_slot_display(self):
        return f"{self.slot_start.strftime('%I:%M %p')} – {self.slot_end.strftime('%I:%M %p')}"
