from django.urls import path
from .views import (
    ClassAttendanceRosterView, MarkAttendanceView,
    StudentAttendanceHistoryView, LeaveRequestView,
    SmartAttendanceVerifyView, FaceProfileEnrollView,
    ManualAttendanceRequestView, SmartAttendanceLogListView
)

urlpatterns = [
    path('roster/', ClassAttendanceRosterView.as_view(), name='attendance-roster'),
    path('mark/', MarkAttendanceView.as_view(), name='attendance-mark'),
    path('student-history/', StudentAttendanceHistoryView.as_view(), name='attendance-student-history'),
    path('leave-requests/', LeaveRequestView.as_view(), name='attendance-leave-requests'),
    path('leave-requests/<int:pk>/', LeaveRequestView.as_view(), name='attendance-leave-request-update'),
    path('smart-verify/', SmartAttendanceVerifyView.as_view(), name='attendance-smart-verify'),
    path('enroll-face/', FaceProfileEnrollView.as_view(), name='attendance-enroll-face'),
    path('manual-requests/', ManualAttendanceRequestView.as_view(), name='attendance-manual-requests'),
    path('manual-requests/<int:pk>/', ManualAttendanceRequestView.as_view(), name='attendance-manual-request-detail'),
    path('smart-logs/', SmartAttendanceLogListView.as_view(), name='attendance-smart-logs'),
]
