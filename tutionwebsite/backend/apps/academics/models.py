from django.db import models
from django.conf import settings

class ClassRoom(models.Model):
    name = models.CharField(max_length=50) # e.g. Class 1, Class 10
    grade_number = models.PositiveSmallIntegerField() # 1 to 10
    section = models.CharField(max_length=10, default='A')
    room_number = models.CharField(max_length=20, blank=True, null=True)
    capacity = models.PositiveIntegerField(default=30)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['grade_number', 'section']
        unique_together = ('grade_number', 'section')

    def __str__(self):
        return f"{self.name} - Section {self.section}"


class Subject(models.Model):
    name = models.CharField(max_length=100) # Mathematics, Science, English, etc.
    code = models.CharField(max_length=20, blank=True, null=True)
    class_room = models.ForeignKey(ClassRoom, on_delete=models.CASCADE, related_name='subjects')
    description = models.TextField(blank=True, null=True)

    class Meta:
        ordering = ['class_room__grade_number', 'name']
        unique_together = ('name', 'class_room')

    def __str__(self):
        return f"{self.name} ({self.class_room.name})"


class Course(models.Model):
    STATUS_CHOICES = [
        ('UPCOMING', 'Upcoming'),
        ('ONGOING', 'Ongoing'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    ]
    PAYMENT_FREQ_CHOICES = [
        ('MONTHLY', 'Monthly'),
        ('QUARTERLY', 'Quarterly'),
        ('ANNUALLY', 'Annually'),
        ('ONE_TIME', 'One-Time'),
    ]

    title = models.CharField(max_length=200)
    class_room = models.ForeignKey(ClassRoom, on_delete=models.CASCADE, related_name='courses')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name='courses')
    teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='courses')
    description = models.TextField()
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    fee_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    payment_frequency = models.CharField(max_length=20, choices=PAYMENT_FREQ_CHOICES, default='MONTHLY')
    available_seats = models.PositiveIntegerField(default=25)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='ONGOING')
    batch_timing = models.CharField(
        max_length=50,
        choices=[
            ('EVENING', 'Evening Batch (5:00 PM – 9:30 PM)'),
            ('MORNING', 'Morning Batch'),
            ('BOTH', 'Configured Morning & Evening Batches'),
        ],
        default='EVENING'
    )
    is_published = models.BooleanField(default=True)
    practice_sessions = models.TextField(blank=True, null=True, default='Daily 45-minute structured concept practice drills and doubt-clearing sessions.')
    practical_sessions = models.TextField(blank=True, null=True, default='Weekend hands-on science experiments, mental math speed tests, and logic puzzles.')
    ai_special_sessions = models.TextField(blank=True, null=True, help_text='AI learning program curriculum (Classes 7-10)')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['class_room__grade_number', 'title']

    def __str__(self):
        return f"{self.title} - {self.class_room.name}"


class Timetable(models.Model):
    DAY_CHOICES = [
        ('MONDAY', 'Monday'),
        ('TUESDAY', 'Tuesday'),
        ('WEDNESDAY', 'Wednesday'),
        ('THURSDAY', 'Thursday'),
        ('FRIDAY', 'Friday'),
        ('SATURDAY', 'Saturday'),
        ('SUNDAY', 'Sunday'),
    ]

    class_room = models.ForeignKey(ClassRoom, on_delete=models.CASCADE, related_name='timetables')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name='timetables')
    teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='timetables')
    day_of_week = models.CharField(max_length=15, choices=DAY_CHOICES)
    start_time = models.TimeField()
    end_time = models.TimeField()
    room = models.CharField(max_length=30, blank=True, null=True)

    class Meta:
        ordering = ['day_of_week', 'start_time']

    def __str__(self):
        return f"{self.class_room.name} - {self.subject.name} ({self.day_of_week} {self.start_time}-{self.end_time})"


class ClassSession(models.Model):
    timetable = models.ForeignKey(Timetable, on_delete=models.SET_NULL, null=True, blank=True, related_name='sessions')
    class_room = models.ForeignKey(ClassRoom, on_delete=models.CASCADE, related_name='sessions')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name='sessions')
    teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='sessions')
    session_date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    topic = models.CharField(max_length=255, blank=True, null=True)
    is_completed = models.BooleanField(default=False)
    is_cancelled = models.BooleanField(default=False)

    class Meta:
        ordering = ['-session_date', 'start_time']

    def __str__(self):
        return f"{self.class_room.name} - {self.subject.name} on {self.session_date}"


class StudyMaterial(models.Model):
    title = models.CharField(max_length=200)
    class_room = models.ForeignKey(ClassRoom, on_delete=models.CASCADE, related_name='study_materials')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name='study_materials')
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    file_url = models.CharField(max_length=500, blank=True, null=True) # supports external link or local file URL
    description = models.TextField(blank=True, null=True)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.class_room.name} - {self.subject.name})"


class LiveClass(models.Model):
    STATUS_CHOICES = [
        ('SCHEDULED', 'Scheduled'),
        ('LIVE', 'Live Now'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    ]

    title = models.CharField(max_length=200)
    class_room = models.ForeignKey(ClassRoom, on_delete=models.CASCADE, related_name='live_classes')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name='live_classes')
    teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.CASCADE, related_name='live_classes')
    scheduled_at = models.DateTimeField()
    duration_minutes = models.PositiveIntegerField(default=60)
    meeting_url = models.URLField(max_length=500) # Google Meet / Zoom URL
    instructions = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='SCHEDULED')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-scheduled_at']

    def __str__(self):
        return f"{self.title} - {self.class_room.name} at {self.scheduled_at}"


class RecordedLesson(models.Model):
    title = models.CharField(max_length=200)
    class_room = models.ForeignKey(ClassRoom, on_delete=models.CASCADE, related_name='recorded_lessons')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name='recorded_lessons')
    teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='recorded_lessons')
    video_url = models.URLField(max_length=500) # YouTube unlisted, Vimeo, or MP4 URL
    duration_minutes = models.PositiveIntegerField(default=45)
    description = models.TextField(blank=True, null=True)
    study_material_url = models.CharField(max_length=500, blank=True, null=True, help_text='Link to accompanying PDF notes/problems')
    is_published = models.BooleanField(default=True)
    upload_date = models.DateField(auto_now_add=True)

    class Meta:
        ordering = ['-upload_date', '-id']

    def __str__(self):
        return f"{self.title} - {self.class_room.name}"
