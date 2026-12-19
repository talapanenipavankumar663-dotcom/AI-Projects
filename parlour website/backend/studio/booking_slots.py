from django.db.models import F

from .models import BookingSlotCapacity


MAX_BOOKINGS_PER_SLOT = 20


class BookingSlotFull(Exception):
    pass


def active_bookings_for_slot(booking_date, booking_time):
    capacity = BookingSlotCapacity.objects.filter(
        booking_date=booking_date,
        booking_time=booking_time,
    ).first()
    return capacity.active_count if capacity else 0


def reserve_booking_slot(booking_date, booking_time):
    capacity, _ = BookingSlotCapacity.objects.get_or_create(
        booking_date=booking_date,
        booking_time=booking_time,
    )
    updated = BookingSlotCapacity.objects.filter(
        pk=capacity.pk,
        active_count__lt=MAX_BOOKINGS_PER_SLOT,
    ).update(active_count=F("active_count") + 1)
    if not updated:
        raise BookingSlotFull


def release_booking_slot(booking_date, booking_time):
    updated = BookingSlotCapacity.objects.filter(
        booking_date=booking_date,
        booking_time=booking_time,
        active_count__gt=0,
    ).update(active_count=F("active_count") - 1)
    if not updated:
        raise RuntimeError(
            f"No active slot capacity reservation for {booking_date} {booking_time}."
        )
