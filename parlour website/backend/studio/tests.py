import smtplib
from datetime import timedelta
from unittest import mock

from django import forms
from django.contrib import admin
from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from .models import Appointment, BookingSlotCapacity, ContactInquiry, Service, Testimonial


class StudioPageTests(TestCase):
    def test_seeded_content_is_available(self):
        self.assertEqual(Service.objects.count(), 30)
        self.assertEqual(Testimonial.objects.filter(is_demo=True).count(), 3)
        response = self.client.get(reverse("home"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Celebrity Salon")
        self.assertContains(response, "Reveal Your")
        self.assertContains(response, "Natural Beauty")
        self.assertContains(response, "Look Beautiful. Feel Confident.")
        self.assertContains(response, "Premium Beauty &amp; Hair Care Services")
        self.assertContains(response, 'href="#services"')
        self.assertContains(response, 'id="services"')
        self.assertContains(response, reverse("booking"))
        self.assertContains(response, "snowfall-canvas")

    def test_service_category_filter_and_detail(self):
        response = self.client.get(reverse("services"), {"category": "bridal"})
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Bridal Makeup")
        self.assertContains(response, "Bridal Hairstyling")
        self.assertContains(response, "Wedding Day Draping")
        self.assertNotContains(response, "Haircut &amp; Styling")
        service = Service.objects.get(service_name="Bridal Makeup")
        self.assertEqual(
            self.client.get(reverse("service_detail", args=[service.pk])).status_code,
            200,
        )


class BookingTests(TestCase):
    def setUp(self):
        self.customer = get_user_model().objects.create_user(
            username="customer",
            email="customer@example.test",
            password="Secure-test-password-2026",
        )
        self.client.force_login(self.customer)
        self.service = Service.objects.get(service_name="Haircut & Styling")
        self.booking_date = timezone.localdate() + timedelta(days=2)
        self.payload = {
            "customer_name": "Avery Taylor",
            "mobile_number": "+91 98765 43210",
            "email": "avery@example.test",
            "service": self.service.pk,
            "booking_date": self.booking_date.isoformat(),
            "booking_time": "11:00",
        }

    def test_guest_must_log_in_before_booking(self):
        self.client.logout()
        response = self.client.get(reverse("booking"))
        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse("customer_login")))
        self.assertEqual(Appointment.objects.count(), 0)

    def test_booking_is_saved_and_confirmation_uses_saved_record(self):
        response = self.client.post(reverse("booking"), self.payload)
        appointment = Appointment.objects.get()
        self.assertEqual(response.status_code, 302)
        self.assertEqual(
            response.url,
            reverse("booking_success", args=[appointment.booking_reference]),
        )
        self.assertEqual(len(mail.outbox), 1)
        confirmation_email = mail.outbox[0]
        self.assertEqual(confirmation_email.from_email, "naidupavan663@gmail.com")
        self.assertEqual(confirmation_email.to, ["avery@example.test"])
        self.assertIn("Celebrity Salon", confirmation_email.body)
        self.assertIn("Haircut & Styling", confirmation_email.body)
        self.assertIn(appointment.booking_date.strftime("%A, %d %B %Y"), confirmation_email.body)
        self.assertIn(appointment.booking_time.strftime("%I:%M %p"), confirmation_email.body)
        self.assertIn(appointment.mobile_number, confirmation_email.body)
        self.assertIn("Price: INR", confirmation_email.body)
        self.assertIn(str(appointment.booking_reference).upper(), confirmation_email.body)

        confirmation = self.client.get(response.url)
        self.assertContains(confirmation, "Avery Taylor")
        self.assertContains(confirmation, "Haircut &amp; Styling")
        self.assertContains(confirmation, str(appointment.booking_reference).upper())

    def test_duplicate_active_service_slot_is_rejected(self):
        self.client.post(reverse("booking"), self.payload)
        response = self.client.post(reverse("booking"), self.payload)
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "already booked")
        self.assertEqual(Appointment.objects.count(), 1)

    def test_cancelled_booking_releases_its_time_slot(self):
        self.client.post(reverse("booking"), self.payload)
        appointment = Appointment.objects.get()
        staff = get_user_model().objects.create_user(
            username="staff",
            password="Secure-staff-password-2026",
            is_staff=True,
        )
        self.client.force_login(staff)
        self.client.post(
            reverse("staff_reject_appointment", args=[appointment.pk])
        )
        self.client.force_login(self.customer)
        response = self.client.post(reverse("booking"), self.payload)
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Appointment.objects.count(), 2)

    def test_past_date_is_rejected(self):
        self.payload["booking_date"] = (timezone.localdate() - timedelta(days=1)).isoformat()
        response = self.client.post(reverse("booking"), self.payload)
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Choose today or a future date.")
        self.assertEqual(Appointment.objects.count(), 0)

    @mock.patch("studio.views.send_mail", side_effect=smtplib.SMTPException("SMTP unavailable"))
    def test_booking_is_saved_and_user_is_warned_when_email_fails(self, send_mail_mock):
        with self.assertLogs("studio.views", level="ERROR"):
            response = self.client.post(reverse("booking"), self.payload)
        appointment = Appointment.objects.get()
        self.assertEqual(response.status_code, 302)
        send_mail_mock.assert_called_once()

        confirmation = self.client.get(
            reverse("booking_success", args=[appointment.booking_reference])
        )
        self.assertContains(confirmation, "we couldn&#x27;t send the receipt email")

    def test_booking_time_is_a_populated_select_with_full_daily_slots(self):
        response = self.client.get(reverse("booking"))
        form = response.context["form"]
        self.assertIsInstance(form.fields["booking_time"].widget, forms.Select)
        self.assertEqual(len(form.fields["booking_time"].widget.choices), 35)
        self.assertContains(response, 'id="id_booking_time"')
        self.assertContains(response, "06:00 AM")
        self.assertContains(response, "10:30 PM")

    def test_sunday_booking_times_are_limited_to_before_one_pm(self):
        days_until_sunday = (6 - timezone.localdate().weekday()) % 7 or 7
        sunday = timezone.localdate() + timedelta(days=days_until_sunday)
        self.payload.update(
            booking_date=sunday.isoformat(),
            booking_time="13:00",
        )
        response = self.client.post(reverse("booking"), self.payload)
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Sunday appointments are available from 6:00 AM to 1:00 PM.")
        self.assertEqual(Appointment.objects.count(), 0)

    def test_sunday_booking_before_one_pm_is_accepted(self):
        days_until_sunday = (6 - timezone.localdate().weekday()) % 7 or 7
        sunday = timezone.localdate() + timedelta(days=days_until_sunday)
        self.payload.update(
            booking_date=sunday.isoformat(),
            booking_time="12:30",
        )
        response = self.client.post(reverse("booking"), self.payload)
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Appointment.objects.count(), 1)

    def test_booking_page_explains_daily_hours_and_filters_sunday_slots(self):
        response = self.client.get(reverse("booking"))
        self.assertContains(response, "Monday–Saturday: 6:00 AM–11:00 PM.")
        self.assertContains(response, "Sunday: 6:00 AM–1:00 PM.")
        self.assertContains(response, 'aria-describedby="booking-hours"')

    def test_booking_capacity_is_shared_across_services(self):
        BookingSlotCapacity.objects.create(
            booking_date=self.booking_date,
            booking_time="11:00",
            active_count=20,
        )
        response = self.client.post(reverse("booking"), self.payload)
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "maximum capacity of 20 bookings")
        self.assertEqual(Appointment.objects.count(), 0)

    def test_slot_availability_reports_full_time(self):
        BookingSlotCapacity.objects.create(
            booking_date=self.booking_date,
            booking_time="11:00",
            active_count=20,
        )
        response = self.client.get(
            reverse("slot_availability"),
            {"date": self.booking_date.isoformat()},
        )
        self.assertEqual(response.status_code, 200)
        slot = next(slot for slot in response.json()["slots"] if slot["value"] == "11:00")
        self.assertFalse(slot["available"])
        self.assertEqual(slot["bookings"], 20)


class CustomerAccountTests(TestCase):
    def test_customer_login_redirects_to_history(self):
        customer = get_user_model().objects.create_user(
            username="existing-customer",
            password="Secure-customer-password-2026",
        )
        response = self.client.post(
            reverse("customer_login"),
            {
                "username": "existing-customer",
                "password": "Secure-customer-password-2026",
            },
        )
        self.assertRedirects(response, reverse("customer_bookings"))
        self.assertTrue(response.wsgi_request.user.is_authenticated)

    def test_registration_signs_customer_in(self):
        response = self.client.post(
            reverse("customer_register"),
            {
                "username": "newcustomer",
                "email": "newcustomer@example.test",
                "password1": "Secure-test-password-2026",
                "password2": "Secure-test-password-2026",
            },
        )
        self.assertRedirects(response, reverse("customer_bookings"))
        self.assertTrue(response.wsgi_request.user.is_authenticated)

    def test_customer_history_only_contains_appointments_owned_by_customer(self):
        user_model = get_user_model()
        customer = user_model.objects.create_user(username="history-owner")
        other_customer = user_model.objects.create_user(username="other-customer")
        service = Service.objects.get(service_name="Haircut & Styling")
        today = timezone.localdate() + timedelta(days=2)
        own = Appointment.objects.create(
            customer=customer,
            customer_name="History Owner",
            mobile_number="+91 98765 43210",
            email="owner@example.test",
            service=service,
            booking_date=today,
            booking_time="11:00",
        )
        private = Appointment.objects.create(
            customer=other_customer,
            customer_name="Private Customer",
            mobile_number="+91 98765 43211",
            email="private@example.test",
            service=service,
            booking_date=today + timedelta(days=1),
            booking_time="11:00",
        )
        self.client.force_login(customer)
        response = self.client.get(reverse("customer_bookings"))
        self.assertContains(response, str(own.booking_reference).upper())
        self.assertContains(response, "History Owner")
        self.assertNotContains(response, str(private.booking_reference).upper())
        self.assertNotContains(response, "Private Customer")

    def test_homepage_displays_latest_customer_booking_status(self):
        customer = get_user_model().objects.create_user(username="home-customer")
        appointment = Appointment.objects.create(
            customer=customer,
            customer_name="Home Customer",
            mobile_number="+91 98765 43210",
            email="home@example.test",
            service=Service.objects.get(service_name="Haircut & Styling"),
            booking_date=timezone.localdate() + timedelta(days=1),
            booking_time="11:00",
        )
        self.client.force_login(customer)
        response = self.client.get(reverse("home"))
        self.assertContains(response, "Your appointment is waiting for salon confirmation.")
        self.assertEqual(response.context["latest_appointment"], appointment)


class StaffDashboardTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.staff = user_model.objects.create_user(
            username="dashboard-staff",
            password="Secure-staff-password-2026",
            is_staff=True,
        )
        self.customer = user_model.objects.create_user(
            username="dashboard-customer",
            password="Secure-customer-password-2026",
        )
        self.service = Service.objects.get(service_name="Haircut & Styling")
        self.booking_date = timezone.localdate() + timedelta(days=2)
        self.appointment = Appointment.objects.create(
            customer=self.customer,
            customer_name="Dashboard Customer",
            mobile_number="+91 98765 43210",
            email="dashboard@example.test",
            service=self.service,
            booking_date=self.booking_date,
            booking_time="11:00",
        )
        BookingSlotCapacity.objects.create(
            booking_date=self.booking_date,
            booking_time="11:00",
            active_count=1,
        )
        self.client.force_login(self.staff)

    def test_dashboard_requires_staff_access(self):
        self.client.logout()
        response = self.client.get(reverse("staff_dashboard"))
        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse("staff_login")))

        self.client.force_login(self.customer)
        response = self.client.get(reverse("staff_dashboard"))
        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse("staff_login")))

    def test_staff_login_rejects_customer_accounts(self):
        self.client.logout()
        response = self.client.post(
            reverse("staff_login"),
            {
                "username": "dashboard-customer",
                "password": "Secure-customer-password-2026",
            },
        )
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "staff access")

    def test_staff_login_redirects_to_dashboard(self):
        self.client.logout()
        response = self.client.post(
            reverse("staff_login"),
            {
                "username": "dashboard-staff",
                "password": "Secure-staff-password-2026",
            },
        )
        self.assertRedirects(response, reverse("staff_dashboard"))

    def test_dashboard_filters_and_summary_use_database_bookings(self):
        response = self.client.get(
            reverse("staff_dashboard"),
            {"status": "pending", "q": "Dashboard Customer"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context["summary"]["pending"], 1)
        self.assertContains(response, "Dashboard Customer")

    def test_notification_endpoint_lists_pending_bookings(self):
        response = self.client.get(reverse("staff_notifications"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["count"], 1)
        self.assertEqual(response.json()["notifications"][0]["customer"], "Dashboard Customer")

    def test_accept_sends_one_confirmation_email_and_cannot_be_repeated(self):
        response = self.client.post(
            reverse("staff_accept_appointment", args=[self.appointment.pk])
        )
        self.assertRedirects(response, reverse("staff_dashboard"))
        self.appointment.refresh_from_db()
        self.assertEqual(self.appointment.status, Appointment.Status.CONFIRMED)
        self.assertEqual(len(mail.outbox), 1)
        email = mail.outbox[0]
        self.assertEqual(email.to, ["dashboard@example.test"])
        self.assertIn("Celebrity Salon", email.body)
        self.assertIn("Confirmed", email.alternatives[0][0])

        self.client.post(
            reverse("staff_accept_appointment", args=[self.appointment.pk])
        )
        self.assertEqual(len(mail.outbox), 1)

    def test_email_failure_is_logged_and_reported_without_resending_on_retry(self):
        action_url = reverse("staff_accept_appointment", args=[self.appointment.pk])
        with mock.patch(
            "studio.views.send_status_email",
            side_effect=smtplib.SMTPException("SMTP unavailable"),
        ) as send_status_email_mock:
            with self.assertLogs("studio.views", level="ERROR"):
                response = self.client.post(action_url, follow=True)
                self.client.post(action_url)
        self.assertContains(response, "email could not be sent")
        self.appointment.refresh_from_db()
        self.assertEqual(self.appointment.status, Appointment.Status.CONFIRMED)
        send_status_email_mock.assert_called_once()

    def test_reject_sends_email_and_releases_capacity(self):
        response = self.client.post(
            reverse("staff_reject_appointment", args=[self.appointment.pk])
        )
        self.assertRedirects(response, reverse("staff_dashboard"))
        self.appointment.refresh_from_db()
        self.assertEqual(self.appointment.status, Appointment.Status.CANCELLED)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("Rejected", mail.outbox[0].alternatives[0][0])
        capacity = BookingSlotCapacity.objects.get(
            booking_date=self.booking_date,
            booking_time="11:00",
        )
        self.assertEqual(capacity.active_count, 0)

    def test_reject_cannot_send_a_duplicate_email(self):
        self.client.post(
            reverse("staff_reject_appointment", args=[self.appointment.pk])
        )
        self.client.post(
            reverse("staff_reject_appointment", args=[self.appointment.pk])
        )
        self.assertEqual(len(mail.outbox), 1)

    def test_customer_cannot_change_appointment_status(self):
        self.client.force_login(self.customer)
        response = self.client.post(
            reverse("staff_accept_appointment", args=[self.appointment.pk])
        )
        self.assertEqual(response.status_code, 302)
        self.appointment.refresh_from_db()
        self.assertEqual(self.appointment.status, Appointment.Status.PENDING)
        self.assertEqual(mail.outbox, [])

    def test_staff_logout_requires_post_and_logs_out(self):
        response = self.client.post(reverse("staff_logout"))
        self.assertRedirects(response, reverse("staff_login"))
        response = self.client.get(reverse("staff_dashboard"))
        self.assertEqual(response.status_code, 302)

class ContactAndAdminTests(TestCase):
    def test_contact_details_are_shown(self):
        response = self.client.get(reverse("contact"))
        self.assertContains(response, "7337254526")
        self.assertContains(response, "naidupavan663@gmail.com")
        self.assertContains(response, "Anantapur, Andhra Pradesh 515641")
        self.assertContains(response, "6:00 AM")

    def test_contact_note_is_saved(self):
        response = self.client.post(
            reverse("contact"),
            {
                "name": "Avery Taylor",
                "email": "avery@example.test",
                "mobile_number": "",
                "message": "Could you tell me more about your services?",
            },
        )
        self.assertRedirects(response, reverse("contact"))
        self.assertEqual(ContactInquiry.objects.count(), 1)

    def test_admin_can_manage_services_and_bookings(self):
        self.assertIn(Service, admin.site._registry)
        self.assertIn(Appointment, admin.site._registry)


class TestimonialPageTests(TestCase):
    def test_reviews_are_paginated_in_pages_of_fifty(self):
        Testimonial.objects.bulk_create(
            [
                Testimonial(
                    customer_name=f"Client {index}",
                    review="A real client review recorded by the studio.",
                    rating=5,
                    is_demo=False,
                    is_published=True,
                )
                for index in range(51)
            ]
        )
        first_page = self.client.get(reverse("testimonials"))
        self.assertEqual(len(first_page.context["testimonials"]), 50)
        self.assertContains(first_page, "More reviews")

        second_page = self.client.get(reverse("testimonials"), {"page": 2})
        self.assertEqual(len(second_page.context["testimonials"]), 4)
        self.assertContains(second_page, "Previous")
        self.assertNotContains(second_page, "More reviews")
