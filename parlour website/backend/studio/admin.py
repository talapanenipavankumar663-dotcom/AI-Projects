
from django.contrib import admin
from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction

from .booking_slots import release_booking_slot, reserve_booking_slot
from .models import Appointment, ContactInquiry, Service, Testimonial


def send_appointment_confirmation_email(appointment_id):
    """
    Send an appointment confirmation email to the customer.
    """

    appointment = Appointment.objects.select_related("service").get(
        pk=appointment_id
    )

    subject = "Appointment Confirmed - GLAMORA BEAUTY STUDIO"

    message = f"""
Dear {appointment.customer_name},

Great news! Your beauty appointment has been confirmed.

==============================
       BOOKING DETAILS
==============================

Booking Reference: {appointment.booking_reference}

Customer Name: {appointment.customer_name}

Mobile Number: {appointment.mobile_number}

Email Address: {appointment.email}

Service: {appointment.service.service_name}

Booking Date: {appointment.booking_date.strftime("%d-%m-%Y")}

Booking Time: {appointment.booking_time.strftime("%I:%M %p")}

Service Price: Rs. {appointment.service.price}

==============================
       SALON DETAILS
==============================

GLAMORA BEAUTY STUDIO

Address: Near Tower Clock, Ananthapuramu

Contact Number: 7337254526

Thank you for choosing GLAMORA BEAUTY STUDIO.

We look forward to welcoming you!

Where Elegance Meets Beauty.
"""

    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[appointment.email],
        fail_silently=False,
    )


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):

    list_display = (
        "service_name",
        "category",
        "price",
        "duration",
        "is_available",
    )

    list_filter = ("category", "is_available")

    search_fields = ("service_name", "description")

    list_editable = ("price", "is_available")

    ordering = ("category", "service_name")


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):

    list_display = (
        "booking_reference",
        "customer_name",
        "mobile_number",
        "email",
        "service",
        "booking_date",
        "booking_time",
        "status",
        "created_at",
    )

    list_filter = ("booking_date", "service", "status")

    search_fields = (
        "customer_name",
        "mobile_number",
        "email",
        "booking_reference",
    )

    # Admin can now change appointment status.
    readonly_fields = (
        "booking_reference",
        "customer",
        "created_at",
    )

    date_hierarchy = "booking_date"

    ordering = ("booking_date", "booking_time")

    def get_readonly_fields(self, request, obj=None):

        if obj is None:
            return self.readonly_fields

        return self.readonly_fields + (
            "service",
            "booking_date",
            "booking_time",
        )

    def save_model(self, request, obj, form, change):

        old_status = None

        if change:
            old_status = (
                Appointment.objects
                .filter(pk=obj.pk)
                .values_list("status", flat=True)
                .first()
            )

        with transaction.atomic():

            # Preserve existing booking slot reservation.
            if not change and obj.status in {
                Appointment.Status.PENDING,
                Appointment.Status.CONFIRMED,
            }:
                reserve_booking_slot(
                    obj.booking_date,
                    obj.booking_time,
                )

            super().save_model(request, obj, form, change)

            # Send email only when status changes
            # from Pending to Confirmed.
            if (
                old_status == Appointment.Status.PENDING
                and obj.status == Appointment.Status.CONFIRMED
            ):
                transaction.on_commit(
                    lambda appointment_id=obj.pk:
                    send_appointment_confirmation_email(appointment_id)
                )

    def delete_model(self, request, obj):

        with transaction.atomic():

            if obj.status in {
                Appointment.Status.PENDING,
                Appointment.Status.CONFIRMED,
            }:
                release_booking_slot(
                    obj.booking_date,
                    obj.booking_time,
                )

            super().delete_model(request, obj)

    def delete_queryset(self, request, queryset):

        with transaction.atomic():

            active_appointments = queryset.filter(
                status__in=[
                    Appointment.Status.PENDING,
                    Appointment.Status.CONFIRMED,
                ]
            )

            for appointment in active_appointments.only(
                "booking_date",
                "booking_time",
            ):
                release_booking_slot(
                    appointment.booking_date,
                    appointment.booking_time,
                )

            super().delete_queryset(request, queryset)


@admin.register(ContactInquiry)
class ContactInquiryAdmin(admin.ModelAdmin):

    list_display = (
        "name",
        "email",
        "mobile_number",
        "status",
        "created_at",
    )

    list_filter = ("status", "created_at")

    search_fields = (
        "name",
        "email",
        "mobile_number",
        "message",
    )

    list_editable = ("status",)

    readonly_fields = ("created_at",)


@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):

    list_display = (
        "customer_name",
        "rating",
        "is_demo",
        "is_published",
        "created_at",
    )

    list_filter = (
        "rating",
        "is_demo",
        "is_published",
    )

    search_fields = (
        "customer_name",
        "review",
    )

    list_editable = (
        "is_demo",
        "is_published",
    )
