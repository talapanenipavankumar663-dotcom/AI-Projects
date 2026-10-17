from django.urls import path
from .views import (
    AdminDashboardStatsView, ExportAttendanceCSVView, ExportFeesCSVView
)

urlpatterns = [
    path('dashboard-stats/', AdminDashboardStatsView.as_view(), name='report-dashboard-stats'),
    path('export-attendance/', ExportAttendanceCSVView.as_view(), name='report-export-attendance'),
    path('export-fees/', ExportFeesCSVView.as_view(), name='report-export-fees'),
]
