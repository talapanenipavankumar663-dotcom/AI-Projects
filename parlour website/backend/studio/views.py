import logging
import smtplib
import uuid
from datetime import time, timedelta

from django.conf import settings
from django.contrib import messages
from django.contrib.auth import login as auth_login
from django.contrib.auth import logout as auth_logout
from django.contrib.auth.decorators import login_required, user_passes_test
from django.contrib.auth.views import LoginView
from django.core.mail import EmailMultiAlternatives, send_mail
from django.core.paginator import Paginator
from django.db import IntegrityError, transaction
from django.db.models import Case, Count, IntegerField, Q, Value, When
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.template.loader import render_to_string
from django.urls import reverse, reverse_lazy
from django.utils import timezone
from django.utils.dateparse import parse_date
from django.views.decorators.http import require_GET, require_POST

from .booking_slots import (
    MAX_BOOKINGS_PER_SLOT,
    BookingSlotFull,
    active_bookings_for_slot,
    release_booking_slot,
    reserve_booking_slot,
)
from .forms import (
    BookingForm,
    ContactForm,
    CustomerRegistrationForm,
    StaffAuthenticationForm,
)
from .models import Appointment, BookingSlotCapacity, Service, Testimonial


logger = logging.getLogger(__name__)


def send_booking_confirmation(appointment):
    subject = f"Appointment request received · {appointment.booking_reference}"
    message = "\n".join(
        [
            f"Hello {appointment.customer_name},",
            "",
            "We received your appointment request. Our team will contact you to confirm it.",
            "",
            f"Booking reference: {str(appointment.booking_reference).upper()}",
            f"Service: {appointment.service.service_name}",
            f"Date: {appointment.booking_date:%A, %d %B %Y}",
            f"Time: {appointment.booking_time:%I:%M %p}",
            f"Duration: {appointment.service.duration} minutes",
            f"Price: INR {appointment.service.price:.2f}",
            f"Your phone: {appointment.mobile_number}",
            f"Your email: {appointment.email}",
            "Status: Pending confirmation",
            "",
            "Celebrity Salon",
            "7337254526",
            settings.STUDIO_EMAIL,
            "Anantapur, Andhra Pradesh 515641",
        ]
    )
    return send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        [appointment.email],
        fail_silently=False,
    )


GALLERY_ITEMS = [
    {
        "title": "Soft glam, beautifully done",
        "category": "Makeup",
        "image": "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "A fresh look for him",
        "category": "Men's grooming",
        "image": "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "A little bridal glow",
        "category": "Bridal",
        "image": "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "The art of a fresh finish",
        "category": "Skin",
        "image": "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "A polished, modern cut",
        "category": "Men's grooming",
        "image": "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "Colour with a little confidence",
        "category": "Hair",
        "image": "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "Your moment in the chair",
        "category": "Studio",
        "image": "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "A moment to feel your best",
        "category": "Men's grooming",
        "image": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "Details that make it yours",
        "category": "Beauty",
        "image": "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "Soft, natural bridal makeup",
        "category": "Bridal",
        "image": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "A clean, considered finish",
        "category": "Men's grooming",
        "image": "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "A little colour, a lot of joy",
        "category": "Hair",
        "image": "https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?auto=format&fit=crop&w=900&q=85",
    },
    {
        "title": "The finishing touch",
        "category": "Beauty",
        "image": "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=900&q=85",
    },
]


def order_services_by_category(queryset):
    return queryset.order_by(
        Case(
            When(category=Service.Category.HAIR, then=Value(0)),
            When(category=Service.Category.SKIN, then=Value(1)),
            When(category=Service.Category.BRIDAL, then=Value(2)),
            When(category=Service.Category.BEAUTY, then=Value(3)),
            output_field=IntegerField(),
        ),
        "service_name",
    )


def home(request):
    services = order_services_by_category(Service.objects.filter(is_available=True))[:6]
    context = {"services": services}
    if request.user.is_authenticated and not request.user.is_staff:
        context["latest_appointment"] = (
            Appointment.objects.filter(customer=request.user)
            .select_related("service")
            .order_by("-created_at")
            .first()
        )
    return render(request, "home.html", context)


def about(request):
    return render(request, "about.html")


def services(request):
    selected_category = request.GET.get("category", "")
    available = Service.objects.filter(is_available=True)
    if selected_category in Service.Category.values:
        available = available.filter(category=selected_category)
    available = order_services_by_category(available)
    return render(
        request,
        "services.html",
        {
            "services": available,
            "categories": Service.Category.choices,
            "selected_category": selected_category,
        },
    )


def service_detail(request, pk):
    service = get_object_or_404(Service, pk=pk, is_available=True)
    return render(request, "service_detail.html", {"service": service})


@login_required(login_url=reverse_lazy("customer_login"))
def booking(request):
    initial = {}
    service_id = request.GET.get("service")
    if service_id and service_id.isdigit():
        initial["service"] = int(service_id)

    form = BookingForm(request.POST or None, initial=initial if request.method == "GET" else None)
    if request.method == "POST" and form.is_valid():
        try:
            with transaction.atomic():
                reserve_booking_slot(
                    form.cleaned_data["booking_date"],
                    form.cleaned_data["booking_time"],
                )
                appointment = form.save(commit=False)
                appointment.customer = request.user
                appointment.save()
        except BookingSlotFull:
            form.add_error(
                "booking_time",
                "Sorry! This slot is fully booked. We have reached the maximum capacity "
                "of 20 bookings. Please select another available time slot.",
            )
        except IntegrityError:
            if Appointment.objects.filter(
                service=form.cleaned_data["service"],
                booking_date=form.cleaned_data["booking_date"],
                booking_time=form.cleaned_data["booking_time"],
            ).exclude(status=Appointment.Status.CANCELLED).exists():
                form.add_error(
                    "booking_time",
                    "That service was just booked for this time. Please choose another slot.",
                )
            else:
                raise
        else:
            try:
                email_count = send_booking_confirmation(appointment)
            except (OSError, smtplib.SMTPException):
                logger.exception(
                    "Could not send booking receipt for appointment %s",
                    appointment.booking_reference,
                )
                messages.warning(
                    request,
                    "Your appointment request was saved, but we couldn't send the receipt email. "
                    "Please contact 7337254526 or naidupavan663@gmail.com.",
                )
            else:
                if email_count:
                    messages.success(
                        request,
                        "Your appointment request has been received and is waiting for salon confirmation.",
                    )
                else:
                    logger.error(
                        "Email backend sent no booking receipt for appointment %s",
                        appointment.booking_reference,
                    )
                    messages.warning(
                        request,
                        "Your appointment request was saved, but we couldn't send the receipt email. "
                        "Please contact 7337254526 or naidupavan663@gmail.com.",
                    )
            return redirect("booking_success", reference=appointment.booking_reference)

    return render(request, "booking.html", {"form": form})


def booking_success(request, reference):
    appointment = get_object_or_404(
        Appointment.objects.select_related("service"),
        booking_reference=reference,
    )
    return render(request, "booking_success.html", {"appointment": appointment})


def gallery(request):
    return render(request, "gallery.html", {"gallery_items": GALLERY_ITEMS})


def testimonials(request):
    reviews = Testimonial.objects.filter(is_published=True)
    page_obj = Paginator(reviews, 50).get_page(request.GET.get("page"))
    return render(
        request,
        "testimonials.html",
        {
            "testimonials": page_obj.object_list,
            "page_obj": page_obj,
            "review_count": page_obj.paginator.count,
        },
    )


def contact(request):
    form = ContactForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        form.save()
        messages.success(
            request,
            "Thank you. Your message has been received and the studio team can follow up.",
        )
        return redirect("contact")
    return render(request, "contact.html", {"form": form})


def staff_required(view_function):
    return user_passes_test(
        lambda user: user.is_active and user.is_staff,
        login_url=reverse_lazy("staff_login"),
    )(view_function)


class StaffLoginView(LoginView):
    authentication_form = StaffAuthenticationForm
    template_name = "staff/login.html"

    def get_success_url(self):
        return reverse_lazy("staff_dashboard")


class CustomerLoginView(LoginView):
    template_name = "customer/login.html"

    def get_success_url(self):
        return reverse_lazy("customer_bookings")


def customer_register(request):
    if request.user.is_authenticated:
        return redirect("customer_bookings")
    form = CustomerRegistrationForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        customer = form.save()
        auth_login(request, customer)
        messages.success(request, "Your account is ready. You can now book appointments.")
        return redirect("customer_bookings")
    return render(request, "customer/register.html", {"form": form})


@require_POST
def customer_logout(request):
    auth_logout(request)
    return redirect("home")


@staff_required
@require_POST
def staff_logout(request):
    auth_logout(request)
    return redirect("staff_login")


@login_required(login_url=reverse_lazy("customer_login"))
def customer_bookings(request):
    appointments = (
        Appointment.objects.filter(customer=request.user)
        .select_related("service")
        .order_by("-created_at")
    )
    return render(
        request,
        "customer/bookings.html",
        {"appointments": appointments},
    )


@require_GET
def booking_slot_availability(request):
    booking_date = parse_date(request.GET.get("date", ""))
    if not booking_date or booking_date < timezone.localdate():
        return JsonResponse({"error": "Choose a valid booking date."}, status=400)

    slot_counts = dict(
        BookingSlotCapacity.objects.filter(booking_date=booking_date).values_list(
            "booking_time", "active_count"
        )
    )
    slots = []
    for hour in range(6, 23):
        for minute in (0, 30):
            slot = time(hour, minute)
            count = slot_counts.get(slot, 0)
            slots.append(
                {
                    "value": slot.strftime("%H:%M"),
                    "available": count < MAX_BOOKINGS_PER_SLOT,
                    "bookings": count,
                }
            )
    return JsonResponse({"slots": slots})


@staff_required
@require_GET
def staff_dashboard(request):
    today = timezone.localdate()
    appointments = Appointment.objects.select_related("service", "customer")
    filters = {
        "status": request.GET.get("status", "all"),
        "date_filter": request.GET.get("date_filter", "all"),
        "custom_date": request.GET.get("custom_date", ""),
        "search": request.GET.get("q", "").strip(),
    }

    if filters["status"] in {
        Appointment.Status.PENDING,
        Appointment.Status.CONFIRMED,
        Appointment.Status.COMPLETED,
    }:
        appointments = appointments.filter(status=filters["status"])
    elif filters["status"] in {"cancelled", "rejected"}:
        appointments = appointments.filter(status=Appointment.Status.CANCELLED)

    date_filter = filters["date_filter"]
    if date_filter == "today":
        appointments = appointments.filter(booking_date=today)
    elif date_filter == "yesterday":
        appointments = appointments.filter(booking_date=today - timedelta(days=1))
    elif date_filter == "tomorrow":
        appointments = appointments.filter(booking_date=today + timedelta(days=1))
    elif date_filter == "this_week":
        week_start = today - timedelta(days=today.weekday())
        appointments = appointments.filter(
            booking_date__gte=week_start,
            booking_date__lt=week_start + timedelta(days=7),
        )
    elif date_filter == "this_month":
        appointments = appointments.filter(
            booking_date__year=today.year,
            booking_date__month=today.month,
        )
    elif date_filter == "custom":
        custom_date = parse_date(filters["custom_date"])
        if custom_date:
            appointments = appointments.filter(booking_date=custom_date)
        else:
            appointments = appointments.none()

    if filters["search"]:
        search = filters["search"]
        search_query = (
            Q(customer_name__icontains=search)
            | Q(mobile_number__icontains=search)
            | Q(email__icontains=search)
            | Q(service__service_name__icontains=search)
        )
        try:
            booking_reference = uuid.UUID(search)
        except ValueError:
            pass
        else:
            search_query |= Q(booking_reference=booking_reference)
        appointments = appointments.filter(search_query)

    summary = Appointment.objects.aggregate(
        total=Count("pk"),
        today=Count("pk", filter=Q(booking_date=today)),
        pending=Count("pk", filter=Q(status=Appointment.Status.PENDING)),
        confirmed=Count("pk", filter=Q(status=Appointment.Status.CONFIRMED)),
        rejected=Count("pk", filter=Q(status=Appointment.Status.CANCELLED)),
        completed=Count("pk", filter=Q(status=Appointment.Status.COMPLETED)),
    )
    page_obj = Paginator(appointments.order_by("-created_at"), 25).get_page(
        request.GET.get("page")
    )
    page_filters = request.GET.copy()
    page_filters.pop("page", None)
    return render(
        request,
        "staff/dashboard.html",
        {
            "summary": summary,
            "appointments": page_obj.object_list,
            "page_obj": page_obj,
            "filters": filters,
            "page_filters": page_filters.urlencode(),
        },
    )


@staff_required
@require_GET
def staff_notifications(request):
    pending = Appointment.objects.filter(
        status=Appointment.Status.PENDING
    ).select_related("service").order_by("-created_at")
    notifications = [
        {
            "customer": appointment.customer_name,
            "service": appointment.service.service_name,
            "date": appointment.booking_date.strftime("%d %b %Y"),
            "time": appointment.booking_time.strftime("%I:%M %p"),
            "status": appointment.get_status_display(),
            "url": reverse(
                "staff_appointment_detail", kwargs={"pk": appointment.pk}
            ),
        }
        for appointment in pending[:10]
    ]
    return JsonResponse(
        {"count": pending.count(), "notifications": notifications}
    )


@staff_required
@require_GET
def staff_appointment_detail(request, pk):
    appointment = get_object_or_404(
        Appointment.objects.select_related("service", "customer"),
        pk=pk,
    )
    return render(
        request,
        "staff/appointment_detail.html",
        {"appointment": appointment},
    )


def transition_appointment(request, pk, expected_status, new_status):
    try:
        with transaction.atomic():
            appointment = get_object_or_404(
                Appointment.objects.select_related("service"),
                pk=pk,
            )
            updated = Appointment.objects.filter(
                pk=pk,
                status=expected_status,
            ).update(status=new_status)
            if not updated:
                messages.warning(
                    request,
                    "This appointment has already been updated. Refresh the dashboard.",
                )
                return None
            if new_status in {
                Appointment.Status.CANCELLED,
                Appointment.Status.COMPLETED,
            }:
                release_booking_slot(appointment.booking_date, appointment.booking_time)
            appointment.status = new_status
    except RuntimeError:
        logger.exception("Could not release slot capacity for appointment %s", pk)
        messages.error(
            request,
            "The appointment status was not changed because its slot capacity could not be updated.",
        )
        return None
    return appointment


def send_status_email(appointment, status):
    context = {
        "appointment": appointment,
        "status_label": "Confirmed" if status == "confirmed" else "Rejected",
        "studio_email": settings.STUDIO_EMAIL,
        "studio_phone": "7337254526",
        "studio_address": "Anantapur, Andhra Pradesh 515641",
    }
    subject = (
        f"Appointment {context['status_label'].lower()} · "
        f"{appointment.booking_reference}"
    )
    text_body = render_to_string(
        f"emails/appointment_{status}.txt",
        context,
    )
    html_body = render_to_string(
        f"emails/appointment_{status}.html",
        context,
    )
    email = EmailMultiAlternatives(
        subject,
        text_body,
        settings.DEFAULT_FROM_EMAIL,
        [appointment.email],
    )
    email.attach_alternative(html_body, "text/html")
    return email.send(fail_silently=False)


@staff_required
@require_POST
def staff_accept_appointment(request, pk):
    appointment = transition_appointment(
        request,
        pk,
        Appointment.Status.PENDING,
        Appointment.Status.CONFIRMED,
    )
    if appointment:
        try:
            sent = send_status_email(appointment, "confirmed")
        except (OSError, smtplib.SMTPException):
            logger.exception(
                "Could not send confirmation for appointment %s",
                appointment.booking_reference,
            )
            messages.error(
                request,
                "The appointment was confirmed, but its email could not be sent. Check the server log.",
            )
        else:
            if sent:
                messages.success(request, "Appointment confirmed and customer notified.")
            else:
                logger.error(
                    "Email backend sent no confirmation for appointment %s",
                    appointment.booking_reference,
                )
                messages.error(
                    request,
                    "The appointment was confirmed, but its email could not be sent.",
                )
    return redirect("staff_dashboard")


@staff_required
@require_POST
def staff_reject_appointment(request, pk):
    appointment = transition_appointment(
        request,
        pk,
        Appointment.Status.PENDING,
        Appointment.Status.CANCELLED,
    )
    if appointment:
        try:
            sent = send_status_email(appointment, "rejected")
        except (OSError, smtplib.SMTPException):
            logger.exception(
                "Could not send rejection for appointment %s",
                appointment.booking_reference,
            )
            messages.error(
                request,
                "The appointment was rejected, but its email could not be sent. Check the server log.",
            )
        else:
            if sent:
                messages.success(request, "Appointment rejected and customer notified.")
            else:
                logger.error(
                    "Email backend sent no rejection for appointment %s",
                    appointment.booking_reference,
                )
                messages.error(
                    request,
                    "The appointment was rejected, but its email could not be sent.",
                )
    return redirect("staff_dashboard")


@staff_required
@require_POST
def staff_complete_appointment(request, pk):
    appointment = transition_appointment(
        request,
        pk,
        Appointment.Status.CONFIRMED,
        Appointment.Status.COMPLETED,
    )
    if appointment:
        messages.success(request, "Appointment marked as completed.")
    return redirect("staff_dashboard")
