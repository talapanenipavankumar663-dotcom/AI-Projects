from django.urls import path
from .views import (
    StudentListView, StudentDetailView, StudentRollNumberSearchView,
    StudentMeDashboardView, EnrollmentSubmitView,
    EnrollmentApplicationListView, EnrollmentApprovalView
)

urlpatterns = [
    path('', StudentListView.as_view(), name='student-list'),
    path('<int:pk>/', StudentDetailView.as_view(), name='student-detail'),
    path('search-roll/', StudentRollNumberSearchView.as_view(), name='student-search-roll'),
    path('me/', StudentMeDashboardView.as_view(), name='student-me-dashboard'),
    path('enroll/', EnrollmentSubmitView.as_view(), name='student-enroll-submit'),
    path('enrollments/', EnrollmentApplicationListView.as_view(), name='student-enrollments-list'),
    path('enrollments/<int:pk>/approve/', EnrollmentApprovalView.as_view(), name='student-enrollment-approve'),
]
