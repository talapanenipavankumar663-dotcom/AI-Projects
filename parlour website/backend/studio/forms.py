import re
from datetime import time

from django import forms
from django.contrib.auth import get_user_model
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from django.utils import timezone

from .booking_slots import MAX_BOOKINGS_PER_SLOT, active_bookings_for_slot
from .models import Appointment, ContactInquiry, Service


class StaffAuthenticationForm(AuthenticationForm):
    def confirm_login_allowed(self, user):
        super().confirm_login_allowed(user)
        if not user.is_staff:
            raise forms.ValidationError(
                "This account does not have staff access.",
                code="staff_required",
            )


class CustomerRegistrationForm(UserCreationForm):
    email = forms.EmailField(
        required=True,
        widget=forms.EmailInput(attrs={"autocomplete": "email"}),
    )

    class Meta(UserCreationForm.Meta):
        model = get_user_model()
        fields = ("username", "email")

    def clean_email(self):
        email = self.cleaned_data["email"].strip().lower()
        if get_user_model().objects.filter(email__iexact=email).exists():
            raise forms.ValidationError("An account already uses this email address.")
        return email


class BookingForm(forms.ModelForm):
    class Meta:
        model = Appointment
        fields = [
            "customer_name",
            "mobile_number",
            "email",
            "service",
            "booking_date",
            "booking_time",
        ]
        widgets = {
            "customer_name": forms.TextInput(
                attrs={"autocomplete": "name", "placeholder": "Your full name"}
            ),
            "mobile_number": forms.TextInput(
                attrs={
                    "autocomplete": "tel",
                    "placeholder": "+91 98765 43210",
                    "inputmode": "tel",
                }
            ),
            "email": forms.EmailInput(
                attrs={"autocomplete": "email", "placeholder": "you@example.com"}
            ),
            "service": forms.Select(),
            "booking_date": forms.DateInput(attrs={"type": "date"}, format="%Y-%m-%d"),
            "booking_time": forms.Select(
                attrs={"aria-describedby": "booking-hours"}
            ),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["service"].queryset = Service.objects.filter(is_available=True)
        self.fields["booking_date"].widget.attrs["min"] = timezone.localdate().isoformat()
        self.fields["booking_time"].widget.choices = [
            ("", "Choose a time")
        ] + [
            (slot.strftime("%H:%M"), slot.strftime("%I:%M %p"))
            for hour in range(6, 23)
            for minute in (0, 30)
            for slot in [time(hour, minute)]
        ]
        for field in self.fields.values():
            field.widget.attrs.setdefault("class", "form-control")

    def clean_customer_name(self):
        name = " ".join(self.cleaned_data["customer_name"].split())
        if (
            len(name) < 2
            or not name[0].isalpha()
            or not all(character.isalpha() or character in " .'-" for character in name)
        ):
            raise forms.ValidationError("Enter a name using letters and common punctuation.")
        return name

    def clean_mobile_number(self):
        number = self.cleaned_data["mobile_number"].strip()
        if not re.fullmatch(r"\+?[0-9][0-9 ()-]{7,18}[0-9]", number):
            raise forms.ValidationError("Enter a valid phone number.")
        digits = re.sub(r"\D", "", number)
        if not 8 <= len(digits) <= 15:
            raise forms.ValidationError("Phone numbers must contain 8 to 15 digits.")
        return number

    def clean_booking_date(self):
        date = self.cleaned_data["booking_date"]
        if date < timezone.localdate():
            raise forms.ValidationError("Choose today or a future date.")
        return date

    def clean(self):
        cleaned_data = super().clean()
        service = cleaned_data.get("service")
        booking_date = cleaned_data.get("booking_date")
        booking_time = cleaned_data.get("booking_time")
        if service and booking_date and booking_time:
            if booking_date.weekday() == 6 and booking_time >= time(13, 0):
                self.add_error(
                    "booking_time",
                    "Sunday appointments are available from 6:00 AM to 1:00 PM.",
                )
            if booking_date == timezone.localdate() and booking_time <= timezone.localtime().time():
                self.add_error("booking_time", "Choose a time later than now.")
            if active_bookings_for_slot(booking_date, booking_time) >= MAX_BOOKINGS_PER_SLOT:
                self.add_error(
                    "booking_time",
                    "Sorry! This slot is fully booked. We have reached the maximum capacity "
                    "of 20 bookings. Please select another available time slot.",
                )
            elif Appointment.objects.filter(
                service=service,
                booking_date=booking_date,
                booking_time=booking_time,
            ).exclude(status=Appointment.Status.CANCELLED).exists():
                self.add_error(
                    "booking_time",
                    "That service is already booked for this time. Please choose another slot.",
                )
        return cleaned_data


class ContactForm(forms.ModelForm):
    class Meta:
        model = ContactInquiry
        fields = ["name", "email", "mobile_number", "message"]
        widgets = {
            "name": forms.TextInput(
                attrs={"autocomplete": "name", "placeholder": "Your name"}
            ),
            "email": forms.EmailInput(
                attrs={"autocomplete": "email", "placeholder": "you@example.com"}
            ),
            "mobile_number": forms.TextInput(
                attrs={"autocomplete": "tel", "placeholder": "Optional phone number"}
            ),
            "message": forms.Textarea(
                attrs={"rows": 5, "placeholder": "How can our team help?"}
            ),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        for field in self.fields.values():
            field.widget.attrs.setdefault("class", "form-control")

    def clean_name(self):
        name = " ".join(self.cleaned_data["name"].split())
        if len(name) < 2:
            raise forms.ValidationError("Enter your name.")
        return name

    def clean_mobile_number(self):
        number = self.cleaned_data["mobile_number"].strip()
        if number and not re.fullmatch(r"\+?[0-9][0-9 ()-]{7,18}[0-9]", number):
            raise forms.ValidationError("Enter a valid phone number or leave it blank.")
        return number
