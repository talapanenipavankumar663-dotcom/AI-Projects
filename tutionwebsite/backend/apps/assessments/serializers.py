from rest_framework import serializers
from .models import (
    Assessment, Question, AssessmentAttempt, AssessmentAnswer,
    Assignment, AssignmentSubmission, MockInterview
)

class QuestionStudentSerializer(serializers.ModelSerializer):
    """Omits correct_option so students cannot see answer key."""
    class Meta:
        model = Question
        fields = ['id', 'question_text', 'question_type', 'marks', 'option_a', 'option_b', 'option_c', 'option_d', 'order']


class QuestionTeacherSerializer(serializers.ModelSerializer):
    class Meta:
        model = Question
        fields = '__all__'


class AssessmentListSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='class_room.name', read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    total_questions = serializers.IntegerField(source='questions.count', read_only=True)

    class Meta:
        model = Assessment
        fields = [
            'id', 'title', 'class_room', 'class_name', 'subject', 'subject_name',
            'assessment_type', 'duration_minutes', 'total_marks', 'passing_marks',
            'is_published', 'instructions', 'total_questions', 'created_at'
        ]


class AssessmentDetailSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='class_room.name', read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    questions = serializers.SerializerMethodField()

    class Meta:
        model = Assessment
        fields = '__all__'

    def get_questions(self, obj):
        request = self.context.get('request')
        # If user is student, hide correct_option
        if request and request.user.role == 'STUDENT':
            return QuestionStudentSerializer(obj.questions.all(), many=True).data
        return QuestionTeacherSerializer(obj.questions.all(), many=True).data


class AssessmentAttemptSerializer(serializers.ModelSerializer):
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    assessment_title = serializers.CharField(source='assessment.title', read_only=True)
    percentage = serializers.FloatField(read_only=True)

    class Meta:
        model = AssessmentAttempt
        fields = '__all__'


class AssignmentSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='class_room.name', read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    teacher_name = serializers.CharField(source='teacher.user.get_full_name', read_only=True)

    class Meta:
        model = Assignment
        fields = '__all__'


class AssignmentSubmissionSerializer(serializers.ModelSerializer):
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)

    class Meta:
        model = AssignmentSubmission
        fields = '__all__'
        read_only_fields = ['id', 'submitted_at', 'status']


class MockInterviewSerializer(serializers.ModelSerializer):
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    teacher_name = serializers.CharField(source='teacher.user.get_full_name', read_only=True)

    class Meta:
        model = MockInterview
        fields = '__all__'
