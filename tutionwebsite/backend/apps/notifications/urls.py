from django.urls import path
from .views import (
    NotificationListView, MarkNotificationReadView, MarkAllNotificationsReadView,
    HolidayListCreateView, ContactEnquiryCreateView,
    ContactEnquiryAdminListView, EmailDeliveryLogListView
)

urlpatterns = [
    path('', NotificationListView.as_view(), name='notification-list'),
    path('<int:pk>/mark-read/', MarkNotificationReadView.as_view(), name='notification-mark-read'),
    path('mark-all-read/', MarkAllNotificationsReadView.as_view(), name='notification-mark-all-read'),
    path('holidays/', HolidayListCreateView.as_view(), name='holiday-list-create'),
    path('contact-enquiry/', ContactEnquiryCreateView.as_view(), name='contact-enquiry-create'),
    path('contact-enquiries-admin/', ContactEnquiryAdminListView.as_view(), name='contact-enquiries-admin'),
    path('email-logs/', EmailDeliveryLogListView.as_view(), name='email-delivery-logs'),
]
