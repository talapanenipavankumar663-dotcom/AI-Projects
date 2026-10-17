from django.urls import path
from .views import (
    AppointmentSlotListView, BookAppointmentView,
    AppointmentAdminListView, AppointmentStatusUpdateView
)

urlpatterns = [
    path('slots/', AppointmentSlotListView.as_view(), name='appointment-slots'),
    path('book/', BookAppointmentView.as_view(), name='appointment-book'),
    path('admin-list/', AppointmentAdminListView.as_view(), name='appointment-admin-list'),
    path('<int:pk>/status/', AppointmentStatusUpdateView.as_view(), name='appointment-status-update'),
]
