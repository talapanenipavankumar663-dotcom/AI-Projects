from django.urls import path
from .views import TeacherListView, TeacherMeDashboardView

urlpatterns = [
    path('', TeacherListView.as_view(), name='teacher-list'),
    path('me/', TeacherMeDashboardView.as_view(), name='teacher-me-dashboard'),
]
