from django.db import models
from django.conf import settings

class AttendanceStatus(models.TextChoices):
    PRESENT = 'PRESENT', 'Present'
    ABSENT = 'ABSENT', 'Absent'
    LATE = 'LATE', 'Late'
    APPROVED_LEAVE = 'APPROVED_LEAVE', 'On Approved Leave'

class StudentAttendance(models.Model):
    student = models.ForeignKey('students.StudentProfile', on_delete=models.CASCADE, related_name='attendance_records')
    class_room = models.ForeignKey('academics.ClassRoom', on_delete=models.CASCADE, related_name='student_attendances')
    session_date = models.DateField(db_index=True)
    status = models.CharField(max_length=20, choices=AttendanceStatus.choices, default=AttendanceStatus.PRESENT)
    marked_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    remarks = models.CharField(max_length=255, blank=True, null=True)
    recorded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-session_date', 'student__roll_number']
        unique_together = ('student', 'session_date')

    def __str__(self):
        return f"{self.student.roll_number} - {self.session_date}: {self.status}"


class TeacherAttendance(models.Model):
    TEACHER_ATTENDANCE_STATUS = [
        ('PRESENT', 'Present'),
        ('ABSENT', 'Absent'),
        ('HALF_DAY', 'Half Day'),
        ('APPROVED_LEAVE', 'Approved Leave'),
    ]

    teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.CASCADE, related_name='attendance_records')
    date = models.DateField(db_index=True)
    status = models.CharField(max_length=20, choices=TEACHER_ATTENDANCE_STATUS, default='PRESENT')
    check_in_time = models.TimeField(null=True, blank=True)
    check_out_time = models.TimeField(null=True, blank=True)
    sessions_conducted = models.PositiveSmallIntegerField(default=1)
    remarks = models.CharField(max_length=255, blank=True, null=True)
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    recorded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', 'teacher__teacher_id']
        unique_together = ('teacher', 'date')

    def __str__(self):
        return f"{self.teacher.teacher_id} - {self.date}: {self.status}"


class LeaveRequest(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
        ('CANCELLED', 'Cancelled'),
    ]
    REQUEST_TYPE = [
        ('STUDENT', 'Student Leave'),
        ('TEACHER', 'Teacher Leave'),
    ]

    student = models.ForeignKey('students.StudentProfile', on_delete=models.CASCADE, null=True, blank=True, related_name='leave_requests')
    teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.CASCADE, null=True, blank=True, related_name='leave_requests')
    request_type = models.CharField(max_length=15, choices=REQUEST_TYPE, default='STUDENT')
    start_date = models.DateField()
    end_date = models.DateField()
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    admin_notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        target = self.student.full_name if self.student else (self.teacher.teacher_id if self.teacher else 'User')
        return f"Leave ({self.request_type}) for {target} ({self.start_date} to {self.end_date}) - {self.status}"


class StudentFaceProfile(models.Model):
    student = models.OneToOneField('students.StudentProfile', on_delete=models.CASCADE, related_name='face_profile')
    is_registered = models.BooleanField(default=False)
    face_template = models.TextField(blank=True, null=True, help_text="Biometric template feature vector (never raw photos)")
    parent_consent = models.BooleanField(default=False)
    consent_given_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Face Profile - {self.student.roll_number} ({'Enrolled' if self.is_registered else 'Pending'})"


class SmartAttendanceLog(models.Model):
    STATUS_CHOICES = [
        ('SUCCESS', 'Success - Verified & Marked'),
        ('NO_FACE_DETECTED', 'No Face Detected'),
        ('MULTIPLE_FACES_DETECTED', 'Multiple Faces Detected'),
        ('UNMATCHED_FACE', 'Unmatched Face'),
        ('ALREADY_RECORDED', 'Attendance Already Recorded'),
        ('SESSION_CLOSED', 'Session Closed'),
        ('PERMISSION_DENIED', 'Camera Permission Denied'),
        ('VERIFICATION_UNAVAILABLE', 'Verification Service Unavailable'),
        ('NON_BIOMETRIC_REQUEST', 'Non-Biometric Alternative Requested'),
    ]

    student = models.ForeignKey('students.StudentProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='smart_attendance_logs')
    session_date = models.DateField(auto_now_add=True)
    status = models.CharField(max_length=40, choices=STATUS_CHOICES)
    faces_detected = models.PositiveSmallIntegerField(default=0)
    confidence_score = models.FloatField(null=True, blank=True)
    message = models.TextField()
    ip_address = models.CharField(max_length=60, blank=True, null=True)
    device_info = models.CharField(max_length=255, blank=True, null=True)
    verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        roll = self.student.roll_number if self.student else "Unknown"
        return f"Smart Log ({roll}) - {self.status} at {self.created_at}"


class ManualAttendanceRequest(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending Teacher/Admin Review'),
        ('APPROVED', 'Approved by Faculty'),
        ('REJECTED', 'Rejected'),
    ]

    student = models.ForeignKey('students.StudentProfile', on_delete=models.CASCADE, related_name='manual_attendance_requests')
    session_date = models.DateField()
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    admin_notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Manual Attendance Request: {self.student.roll_number} on {self.session_date} [{self.status}]"
