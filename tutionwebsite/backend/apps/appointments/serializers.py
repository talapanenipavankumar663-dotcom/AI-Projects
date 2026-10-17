from rest_framework import serializers
from datetime import date, time, datetime
from django.db import transaction
from .models import Appointment, AppointmentSlot, AppointmentStatus

class AppointmentSlotSerializer(serializers.ModelSerializer):
    formatted_start = serializers.SerializerMethodField()
    formatted_end = serializers.SerializerMethodField()
    label = serializers.SerializerMethodField()

    class Meta:
        model = AppointmentSlot
        fields = ['id', 'slot_start', 'slot_end', 'formatted_start', 'formatted_end', 'label', 'max_capacity', 'is_active']

    def get_formatted_start(self, obj):
        return obj.slot_start.strftime('%I:%M %p')

    def get_formatted_end(self, obj):
        return obj.slot_end.strftime('%I:%M %p')

    def get_label(self, obj):
        return f"{obj.slot_start.strftime('%I:%M %p')} – {obj.slot_end.strftime('%I:%M %p')}"


class AppointmentSerializer(serializers.ModelSerializer):
    time_slot = serializers.CharField(source='time_slot_display', read_only=True)

    class Meta:
        model = Appointment
        fields = '__all__'
        read_only_fields = ['id', 'reference_number', 'status', 'delayed_email_scheduled', 'delayed_email_sent', 'delayed_email_task_id', 'created_at', 'updated_at']


class AppointmentBookingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Appointment
        fields = [
            'parent_name', 'student_name', 'parent_email', 'parent_phone',
            'student_gender', 'class_to_join', 'student_age', 'address',
            'appointment_date', 'slot_start', 'slot_end', 'reason_or_doubt',
            'additional_message', 'privacy_consent'
        ]

    def validate_appointment_date(self, value):
        if value < date.today():
            raise serializers.ValidationError("Appointment date cannot be in the past.")
        return value

    def validate_privacy_consent(self, value):
        if not value:
            raise serializers.ValidationError("You must agree to the privacy consent to submit an appointment request.")
        return value

    def validate(self, attrs):
        app_date = attrs.get('appointment_date')
        slot_start = attrs.get('slot_start')
        slot_end = attrs.get('slot_end')

        # Check slot exists and is active
        matching_slot = AppointmentSlot.objects.filter(
            slot_start=slot_start,
            slot_end=slot_end,
            is_active=True
        ).first()

        if not matching_slot:
            raise serializers.ValidationError({
                'slot': "The selected time slot is not recognized as an active appointment slot (Available 5:30 PM - 9:30 PM)."
            })

        # Check existing bookings for that slot and date
        existing_count = Appointment.objects.filter(
            appointment_date=app_date,
            slot_start=slot_start,
            slot_end=slot_end
        ).exclude(status=AppointmentStatus.CANCELLED).count()

        if existing_count >= matching_slot.max_capacity:
            raise serializers.ValidationError({
                'slot': f"The slot {slot_start.strftime('%I:%M %p')} – {slot_end.strftime('%I:%M %p')} is fully booked on {app_date.strftime('%d-%b-%Y')}. Please choose another slot."
            })

        return attrs
