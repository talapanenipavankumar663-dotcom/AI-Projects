from datetime import datetime
from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from rest_framework import views, generics, permissions, status
from rest_framework.response import Response

from .models import (
    Assessment, Question, AssessmentAttempt, AssessmentAnswer,
    Assignment, AssignmentSubmission, MockInterview
)
from .serializers import (
    AssessmentListSerializer, AssessmentDetailSerializer,
    AssessmentAttemptSerializer, AssignmentSerializer,
    AssignmentSubmissionSerializer, MockInterviewSerializer
)
from apps.accounts.permissions import IsTeacherOrAdmin
from apps.students.models import StudentProfile

class AssessmentListView(generics.ListCreateAPIView):
    serializer_class = AssessmentListSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.IsAuthenticated()]
        return [IsTeacherOrAdmin()]

    def get_queryset(self):
        user = self.request.user
        qs = Assessment.objects.select_related('class_room', 'subject').all()

        if hasattr(user, 'student_profile'):
            qs = qs.filter(class_room=user.student_profile.grade_level, is_published=True)

        class_id = self.request.query_params.get('class_id')
        if class_id:
            qs = qs.filter(class_room_id=class_id)
        return qs


class AssessmentDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    queryset = Assessment.objects.prefetch_related('questions').all()
    serializer_class = AssessmentDetailSerializer


class SubmitAssessmentView(views.APIView):
    """
    Submits student quiz/test answers, performs automated objective grading,
    calculates score and percentage, and persists results.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({'error': 'Only students can submit assessment attempts.'}, status=status.HTTP_403_FORBIDDEN)

        student = user.student_profile

        try:
            assessment = Assessment.objects.prefetch_related('questions').get(pk=pk)
        except Assessment.DoesNotExist:
            return Response({'error': 'Assessment not found.'}, status=status.HTTP_404_NOT_FOUND)

        answers_data = request.data.get('answers', [])
        # Format: [{'question_id': 1, 'selected_option': 'A', 'text_answer': ''}]

        with transaction.atomic():
            attempt, created = AssessmentAttempt.objects.get_or_create(
                assessment=assessment,
                student=student,
                defaults={'started_at': timezone.now()}
            )

            total_score = Decimal('0.00')
            questions_map = {q.id: q for q in assessment.questions.all()}

            # Clear any previous answers for clean attempt
            attempt.answers.all().delete()

            for item in answers_data:
                q_id = item.get('question_id')
                selected_opt = item.get('selected_option', '').strip().upper()
                text_ans = item.get('text_answer', '')

                question = questions_map.get(q_id)
                if not question:
                    continue

                marks_awarded = Decimal('0.00')
                if question.question_type == 'MCQ':
                    if question.correct_option and selected_opt == question.correct_option.strip().upper():
                        marks_awarded = question.marks
                        total_score += marks_awarded

                AssessmentAnswer.objects.create(
                    attempt=attempt,
                    question=question,
                    selected_option=selected_opt,
                    text_answer=text_ans,
                    marks_awarded=marks_awarded
                )

            attempt.submitted_at = timezone.now()
            attempt.obtained_marks = total_score
            attempt.is_evaluated = True # MCQs evaluated immediately

            # Feedback calculation
            pct = attempt.percentage
            if pct >= 80:
                attempt.feedback = "Outstanding performance! Excellent grasp of concepts."
            elif pct >= 60:
                attempt.feedback = "Good work. Keep practicing to strengthen weak areas."
            elif pct >= 40:
                attempt.feedback = "Satisfactory. Recommended to attend weekend doubt clearing session."
            else:
                attempt.feedback = "Needs improvement. Please consult your subject teacher."

            attempt.save()

        return Response({
            'message': 'Assessment submitted successfully.',
            'attempt_id': attempt.id,
            'obtained_marks': str(attempt.obtained_marks),
            'total_marks': str(assessment.total_marks),
            'percentage': attempt.percentage,
            'feedback': attempt.feedback
        }, status=status.HTTP_200_OK)


class AssessmentResultsView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        user = request.user
        try:
            assessment = Assessment.objects.get(pk=pk)
        except Assessment.DoesNotExist:
            return Response({'error': 'Assessment not found.'}, status=status.HTTP_404_NOT_FOUND)

        if hasattr(user, 'student_profile'):
            attempts = AssessmentAttempt.objects.filter(assessment=assessment, student=user.student_profile)
        else:
            attempts = AssessmentAttempt.objects.filter(assessment=assessment).select_related('student')

        return Response(AssessmentAttemptSerializer(attempts, many=True).data)


class AssignmentListCreateView(generics.ListCreateAPIView):
    serializer_class = AssignmentSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.IsAuthenticated()]
        return [IsTeacherOrAdmin()]

    def get_queryset(self):
        user = self.request.user
        qs = Assignment.objects.select_related('class_room', 'subject', 'teacher__user').all()

        if hasattr(user, 'student_profile'):
            qs = qs.filter(class_room=user.student_profile.grade_level)
        return qs


class SubmitAssignmentView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({'error': 'Only enrolled students can submit assignments.'}, status=status.HTTP_403_FORBIDDEN)

        student = user.student_profile
        try:
            assignment = Assignment.objects.get(pk=pk)
        except Assignment.DoesNotExist:
            return Response({'error': 'Assignment not found.'}, status=status.HTTP_404_NOT_FOUND)

        text_content = request.data.get('submission_text', '')
        attachment = request.data.get('file_attachment', '')

        sub, created = AssignmentSubmission.objects.update_or_create(
            assignment=assignment,
            student=student,
            defaults={
                'submission_text': text_content,
                'file_attachment': attachment,
                'status': 'SUBMITTED',
                'submitted_at': timezone.now()
            }
        )

        return Response({
            'message': 'Assignment submitted successfully.',
            'submission': AssignmentSubmissionSerializer(sub).data
        })


class GradeAssignmentSubmissionView(views.APIView):
    permission_classes = [IsTeacherOrAdmin]

    def post(self, request, pk):
        try:
            sub = AssignmentSubmission.objects.get(pk=pk)
        except AssignmentSubmission.DoesNotExist:
            return Response({'error': 'Submission not found.'}, status=status.HTTP_404_NOT_FOUND)

        marks = Decimal(str(request.data.get('marks_obtained', '0.00')))
        feedback = request.data.get('feedback', '')

        sub.marks_obtained = marks
        sub.feedback = feedback
        sub.status = 'GRADED'
        sub.save()

        return Response({
            'message': 'Assignment evaluated and graded successfully.',
            'submission': AssignmentSubmissionSerializer(sub).data
        })


class MockInterviewListView(generics.ListCreateAPIView):
    permission_classes = [IsTeacherOrAdmin]
    serializer_class = MockInterviewSerializer
    queryset = MockInterview.objects.select_related('student', 'teacher__user').all()
