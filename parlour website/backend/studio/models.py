import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import (
    FileExtensionValidator,
    MaxValueValidator,
    MinValueValidator,
)
from django.db import models
from django.db.models import Q

from .validators import validate_image_size


class Service(models.Model):
    class Category(models.TextChoices):
        HAIR = "hair", "Hair"
        SKIN = "skin", "Skin care"
        BRIDAL = "bridal", "Bridal"
        BEAUTY = "beauty", "Beauty treatments"

    service_name = models.CharField(max_length=120, unique=True)
    category = models.CharField(max_length=20, choices=Category.choices)
    description = models.TextField(max_length=500)
    price = models.DecimalField(max_digits=8, decimal_places=2)
    duration = models.PositiveSmallIntegerField(help_text="Duration in minutes")
    image = models.ImageField(
        upload_to="services/",
        blank=True,
        validators=[
            FileExtensionValidator(["jpg", "jpeg", "png", "webp"]),
            validate_image_size,
        ],
    )
    image_url = models.URLField(max_length=500, blank=True)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["category", "service_name"]

    def __str__(self):
        return self.service_name

    def clean(self):
        super().clean()
        if not self.image and not self.image_url:
            raise ValidationError(
                {"image_url": "Add a service image upload or provide an image URL."}
            )


class Appointment(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"

    booking_reference = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="appointments",
    )
    customer_name = models.CharField(max_length=100)
    mobile_number = models.CharField(max_length=16)
    email = models.EmailField()
    service = models.ForeignKey(Service, on_delete=models.PROTECT, related_name="appointments")
    booking_date = models.DateField()
    booking_time = models.TimeField()
    status = models.CharField(
        max_length=12, choices=Status.choices, default=Status.PENDING
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["booking_date", "booking_time"]
        constraints = [
            models.UniqueConstraint(
                fields=["service", "booking_date", "booking_time"],
                condition=~Q(status="cancelled"),
                name="unique_active_service_slot",
            )
        ]

    def __str__(self):
        return f"{self.customer_name} · {self.booking_reference}"


class BookingSlotCapacity(models.Model):
    booking_date = models.DateField()
    booking_time = models.TimeField()
    active_count = models.PositiveSmallIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["booking_date", "booking_time"],
                name="unique_booking_slot_capacity",
            )
        ]
        ordering = ["booking_date", "booking_time"]

    def __str__(self):
        return f"{self.booking_date} {self.booking_time:%H:%M} ({self.active_count})"


class ContactInquiry(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "New"
        REPLIED = "replied", "Replied"
        CLOSED = "closed", "Closed"

    name = models.CharField(max_length=100)
    email = models.EmailField()
    mobile_number = models.CharField(max_length=16, blank=True)
    message = models.TextField(max_length=2000)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.NEW)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "contact inquiry"
        verbose_name_plural = "contact inquiries"

    def __str__(self):
        return f"{self.name} · {self.created_at:%Y-%m-%d}"


class Testimonial(models.Model):
    customer_name = models.CharField(max_length=100)
    review = models.TextField(max_length=600)
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    is_demo = models.BooleanField(
        default=True,
        help_text="Keep enabled for sample reviews until replaced with verified customer feedback.",
    )
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.customer_name} · {self.rating}/5"
