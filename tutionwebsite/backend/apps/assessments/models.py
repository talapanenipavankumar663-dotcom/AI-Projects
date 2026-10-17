from django.db import models
from django.conf import settings
from decimal import Decimal

class Assessment(models.Model):
    TYPE_CHOICES = [
        ('QUIZ', 'Interactive Quiz'),
        ('UNIT_TEST', 'Unit Test'),
        ('MOCK_TEST', 'Mock Examination'),
        ('TERM_EXAM', 'Term Examination'),
    ]

    title = models.CharField(max_length=200)
    class_room = models.ForeignKey('academics.ClassRoom', on_delete=models.CASCADE, related_name='assessments')
    subject = models.ForeignKey('academics.Subject', on_delete=models.CASCADE, related_name='assessments')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    assessment_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='QUIZ')
    duration_minutes = models.PositiveIntegerField(default=30)
    start_time = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    total_marks = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('20.00'))
    passing_marks = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('8.00'))
    is_published = models.BooleanField(default=True)
    instructions = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.class_room.name} - {self.subject.name})"


class Question(models.Model):
    TYPE_CHOICES = [
        ('MCQ', 'Multiple Choice Question'),
        ('SHORT_ANSWER', 'Short Answer'),
    ]

    assessment = models.ForeignKey(Assessment, on_delete=models.CASCADE, related_name='questions')
    question_text = models.TextField()
    question_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='MCQ')
    marks = models.DecimalField(max_digits=4, decimal_places=2, default=Decimal('1.00'))
    option_a = models.CharField(max_length=255, blank=True, null=True)
    option_b = models.CharField(max_length=255, blank=True, null=True)
    option_c = models.CharField(max_length=255, blank=True, null=True)
    option_d = models.CharField(max_length=255, blank=True, null=True)
    correct_option = models.CharField(max_length=5, blank=True, null=True) # A, B, C, D
    order = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ['order', 'id']

    def __str__(self):
        return f"Q{self.order}: {self.question_text[:50]}"


class AssessmentAttempt(models.Model):
    assessment = models.ForeignKey(Assessment, on_delete=models.CASCADE, related_name='attempts')
    student = models.ForeignKey('students.StudentProfile', on_delete=models.CASCADE, related_name='assessment_attempts')
    started_at = models.DateTimeField(auto_now_add=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    obtained_marks = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('0.00'))
    is_evaluated = models.BooleanField(default=False)
    feedback = models.TextField(blank=True, null=True)

    class Meta:
        ordering = ['-submitted_at', '-id']
        unique_together = ('assessment', 'student')

    def __str__(self):
        return f"{self.student.roll_number} - {self.assessment.title}: {self.obtained_marks}/{self.assessment.total_marks}"

    @property
    def percentage(self):
        if self.assessment.total_marks > 0:
            return round((self.obtained_marks / self.assessment.total_marks) * 100, 1)
        return 0.0


class AssessmentAnswer(models.Model):
    attempt = models.ForeignKey(AssessmentAttempt, on_delete=models.CASCADE, related_name='answers')
    question = models.ForeignKey(Question, on_delete=models.CASCADE)
    selected_option = models.CharField(max_length=5, blank=True, null=True)
    text_answer = models.TextField(blank=True, null=True)
    marks_awarded = models.DecimalField(max_digits=4, decimal_places=2, default=Decimal('0.00'))

    def __str__(self):
        return f"Answer for Q{self.question.id}: {self.selected_option or self.text_answer[:20]}"


class Assignment(models.Model):
    title = models.CharField(max_length=200)
    class_room = models.ForeignKey('academics.ClassRoom', on_delete=models.CASCADE, related_name='assignments')
    subject = models.ForeignKey('academics.Subject', on_delete=models.CASCADE, related_name='assignments')
    teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.SET_NULL, null=True, blank=True, related_name='assignments')
    description = models.TextField()
    due_date = models.DateField()
    total_marks = models.DecimalField(max_digits=6, decimal_places=2, default=Decimal('20.00'))
    attachment_url = models.CharField(max_length=500, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-due_date']

    def __str__(self):
        return f"{self.title} - {self.class_room.name} (Due: {self.due_date})"


class AssignmentSubmission(models.Model):
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name='submissions')
    student = models.ForeignKey('students.StudentProfile', on_delete=models.CASCADE, related_name='submissions')
    submission_text = models.TextField(blank=True, null=True)
    file_attachment = models.CharField(max_length=500, blank=True, null=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    marks_obtained = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    feedback = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, default='SUBMITTED') # SUBMITTED, GRADED

    class Meta:
        ordering = ['-submitted_at']
        unique_together = ('assignment', 'student')

    def __str__(self):
        return f"{self.student.roll_number} - {self.assignment.title} [{self.status}]"


class MockInterview(models.Model):
    STATUS_CHOICES = [
        ('SCHEDULED', 'Scheduled'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    ]

    student = models.ForeignKey('students.StudentProfile', on_delete=models.CASCADE, related_name='mock_interviews')
    teacher = models.ForeignKey('teachers.TeacherProfile', on_delete=models.CASCADE, related_name='mock_interviews')
    subject_course = models.CharField(max_length=150)
    scheduled_at = models.DateTimeField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='SCHEDULED')
    interview_notes = models.TextField(blank=True, null=True)
    feedback_score = models.PositiveSmallIntegerField(null=True, blank=True) # e.g. out of 100
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-scheduled_at']

    def __str__(self):
        return f"Mock Interview: {self.student.roll_number} with {self.teacher.teacher_id} on {self.scheduled_at}"
