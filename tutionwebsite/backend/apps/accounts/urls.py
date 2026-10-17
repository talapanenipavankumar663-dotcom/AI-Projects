from django.urls import path
from .views import RegisterView, LoginView, MeView, CenterSettingsView, AuditLogListView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('login/', LoginView.as_view(), name='auth-login'),
    path('me/', MeView.as_view(), name='auth-me'),
    path('center-settings/', CenterSettingsView.as_view(), name='center-settings'),
    path('audit-logs/', AuditLogListView.as_view(), name='audit-logs'),
]
