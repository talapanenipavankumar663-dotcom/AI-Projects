from django.urls import path

from . import views


urlpatterns = [
    path("", views.home, name="home"),
    path("about/", views.about, name="about"),
    path("services/", views.services, name="services"),
    path("services/<int:pk>/", views.service_detail, name="service_detail"),
    path("booking/slot-availability/", views.booking_slot_availability, name="slot_availability"),
    path("booking/", views.booking, name="booking"),
    path("booking/confirmed/<uuid:reference>/", views.booking_success, name="booking_success"),
    path("customer/register/", views.customer_register, name="customer_register"),
    path("customer/login/", views.CustomerLoginView.as_view(), name="customer_login"),
    path("customer/logout/", views.customer_logout, name="customer_logout"),
    path("customer/bookings/", views.customer_bookings, name="customer_bookings"),
    path("staff/login/", views.StaffLoginView.as_view(), name="staff_login"),
    path("staff/logout/", views.staff_logout, name="staff_logout"),
    path("staff/dashboard/", views.staff_dashboard, name="staff_dashboard"),
    path("staff/notifications/", views.staff_notifications, name="staff_notifications"),
    path(
        "staff/appointments/<int:pk>/",
        views.staff_appointment_detail,
        name="staff_appointment_detail",
    ),
    path(
        "staff/appointments/<int:pk>/accept/",
        views.staff_accept_appointment,
        name="staff_accept_appointment",
    ),
    path(
        "staff/appointments/<int:pk>/reject/",
        views.staff_reject_appointment,
        name="staff_reject_appointment",
    ),
    path(
        "staff/appointments/<int:pk>/complete/",
        views.staff_complete_appointment,
        name="staff_complete_appointment",
    ),
    path("gallery/", views.gallery, name="gallery"),
    path("testimonials/", views.testimonials, name="testimonials"),
    path("contact/", views.contact, name="contact"),
]
