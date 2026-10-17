from django.urls import path
from .views import (
    AssessmentListView, AssessmentDetailView, SubmitAssessmentView,
    AssessmentResultsView, AssignmentListCreateView, SubmitAssignmentView,
    GradeAssignmentSubmissionView, MockInterviewListView
)

urlpatterns = [
    path('', AssessmentListView.as_view(), name='assessment-list'),
    path('<int:pk>/', AssessmentDetailView.as_view(), name='assessment-detail'),
    path('<int:pk>/submit/', SubmitAssessmentView.as_view(), name='assessment-submit'),
    path('<int:pk>/results/', AssessmentResultsView.as_view(), name='assessment-results'),
    path('assignments/', AssignmentListCreateView.as_view(), name='assignment-list'),
    path('assignments/<int:pk>/submit/', SubmitAssignmentView.as_view(), name='assignment-submit'),
    path('assignments/submissions/<int:pk>/grade/', GradeAssignmentSubmissionView.as_view(), name='assignment-grade'),
    path('mock-interviews/', MockInterviewListView.as_view(), name='mock-interview-list'),
]
