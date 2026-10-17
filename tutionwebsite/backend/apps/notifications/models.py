from django.db import models
from django.conf import settings

class NotificationCategory(models.TextChoices):
    HOLIDAY = 'HOLIDAY', 'Holiday Announcement'
    CLASS_CANCELLATION = 'CLASS_CANCELLATION', 'Class Cancellation'
    TIMETABLE_CHANGE = 'TIMETABLE_CHANGE', 'Timetable Change'
    STUDY_MATERIAL = 'STUDY_MATERIAL', 'New Study Material'
    UPCOMING_TEST = 'UPCOMING_TEST', 'Upcoming Test / Exam'
    PUBLISHED_RESULT = 'PUBLISHED_RESULT', 'Published Result'
    ASSIGNMENT = 'ASSIGNMENT', 'Assignment Update'
    FEE_REMINDER = 'FEE_REMINDER', 'Fee Reminder'
    APPOINTMENT = 'APPOINTMENT', 'Appointment Update'
    LEAVE_UPDATE = 'LEAVE_UPDATE', 'Leave Request Update'
    ANNOUNCEMENT = 'ANNOUNCEMENT', 'General Announcement'

class TargetAudience(models.TextChoices):
    ALL = 'ALL', 'All Users'
    STUDENT = 'STUDENT', 'Students Only'
    TEACHER = 'TEACHER', 'Teachers Only'
    PARENT = 'PARENT', 'Parents Only'

class Notification(models.Model):
    title = models.CharField(max_length=200)
    message = models.TextField()
    category = models.CharField(max_length=30, choices=NotificationCategory.choices, default=NotificationCategory.ANNOUNCEMENT)
    target_role = models.CharField(max_length=20, choices=TargetAudience.choices, default=TargetAudience.ALL)
    link_url = models.CharField(max_length=255, blank=True, null=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"[{self.category}] {self.title}"


class NotificationRead(models.Model):
    notification = models.ForeignKey(Notification, on_delete=models.CASCADE, related_name='read_statuses')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notification_reads')
    is_read = models.BooleanField(default=True)
    read_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('notification', 'user')

    def __str__(self):
        return f"{self.user.username} read {self.notification.title}"


class Holiday(models.Model):
    title = models.CharField(max_length=200) # e.g. Dasara Holiday Announcement
    reason = models.CharField(max_length=255)
    start_date = models.DateField()
    end_date = models.DateField()
    description = models.TextField(blank=True, null=True)
    audience = models.CharField(max_length=20, choices=TargetAudience.choices, default=TargetAudience.ALL)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-start_date']

    def __str__(self):
        return f"{self.title} ({self.start_date} to {self.end_date})"


class ContactEnquiry(models.Model):
    full_name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=25, blank=True, null=True)
    subject = models.CharField(max_length=200)
    message = models.TextField()
    is_resolved = models.BooleanField(default=False)
    admin_reply = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.subject} from {self.full_name} ({self.email})"


class EmailDeliveryLog(models.Model):
    STATUS_CHOICES = [
        ('SENT', 'Sent Successfully'),
        ('FAILED', 'Delivery Failed'),
        ('QUEUED', 'Queued / Scheduled'),
    ]

    recipient_email = models.EmailField()
    subject = models.CharField(max_length=255)
    email_type = models.CharField(max_length=50) # APPOINTMENT_ACK, DELAYED_APPOINTMENT, LEAVE_UPDATE, FEE_RECEIPT, etc.
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='SENT')
    error_details = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"[{self.status}] {self.email_type} to {self.recipient_email} on {self.created_at}"
