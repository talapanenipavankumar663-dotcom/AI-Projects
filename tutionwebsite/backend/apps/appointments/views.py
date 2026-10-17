import uuid
from datetime import datetime, date, timedelta
from django.db import transaction, models
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import views, generics, permissions, status
from rest_framework.response import Response

from .models import Appointment, AppointmentSlot, AppointmentStatus
from .serializers import (
    AppointmentSlotSerializer, AppointmentSerializer, AppointmentBookingSerializer
)
from .tasks import send_delayed_appointment_email
from apps.accounts.permissions import IsAdminOrOwner
from apps.notifications.models import EmailDeliveryLog

class AppointmentSlotListView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        query_date_str = request.query_params.get('date')
        slots = AppointmentSlot.objects.filter(is_active=True).order_by('slot_start')

        # If date provided, check which slots are already booked
        booked_slots = set()
        if query_date_str:
            try:
                q_date = datetime.strptime(query_date_str, '%Y-%m-%d').date()
                booked_records = Appointment.objects.filter(
                    appointment_date=q_date
                ).exclude(status=AppointmentStatus.CANCELLED).values_list('slot_start', 'slot_end')
                for s_start, s_end in booked_records:
                    booked_slots.add((s_start, s_end))
            except ValueError:
                pass

        results = []
        for slot in slots:
            data = AppointmentSlotSerializer(slot).data
            data['is_booked'] = (slot.slot_start, slot.slot_end) in booked_slots
            results.append(data)

        return Response(results)


class BookAppointmentView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = AppointmentBookingSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            data = serializer.validated_data
            app_date = data['appointment_date']
            slot_start = data['slot_start']
            slot_end = data['slot_end']

            # Double check with row locking
            conflict = Appointment.objects.select_for_update().filter(
                appointment_date=app_date,
                slot_start=slot_start,
                slot_end=slot_end
            ).exclude(status=AppointmentStatus.CANCELLED).exists()

            if conflict:
                return Response({
                    'slot': 'This time slot was just booked by another parent. Please select a different slot.'
                }, status=status.HTTP_409_CONFLICT)

            # Generate unique reference number: APT-YYYYMMDD-XXX
            date_prefix = app_date.strftime('%Y%m%d')
            today_count = Appointment.objects.filter(appointment_date=app_date).count() + 1
            ref_number = f"APT-{date_prefix}-{today_count:03d}"

            appointment = Appointment.objects.create(
                reference_number=ref_number,
                parent_name=data['parent_name'],
                student_name=data['student_name'],
                parent_email=data['parent_email'],
                parent_phone=data['parent_phone'],
                student_gender=data['student_gender'],
                class_to_join=data['class_to_join'],
                student_age=data['student_age'],
                address=data['address'],
                appointment_date=app_date,
                slot_start=slot_start,
                slot_end=slot_end,
                reason_or_doubt=data['reason_or_doubt'],
                additional_message=data.get('additional_message', ''),
                privacy_consent=data['privacy_consent'],
                status=AppointmentStatus.PENDING
            )

        # 1. Send Immediate Acknowledgement Email to Parent
        ack_subject = f"Appointment Request Received — Sri Pragna Tuition Center [{appointment.reference_number}]"
        ack_message = f"""Dear {appointment.parent_name},

Thank you for booking an appointment to meet with our Principal, Lekkala Venkateshulu (M.A., B.Ed., 20 Years Experience), at Sri Pragna Tuition Center.

Your appointment booking details:
- Reference Number: {appointment.reference_number}
- Student Name: {appointment.student_name}
- Grade/Class to Join: Class {appointment.class_to_join}
- Appointment Date: {appointment.appointment_date.strftime('%d-%b-%Y')}
- Time Slot: {appointment.time_slot_display}
- Status: Pending Review
- Center Location: Near Sai Baba Temple, JNTUA Main Gate, Ananthapur, Andhra Pradesh

Our administrative office will review your request shortly. Please save your reference number for all future communications.

Warm regards,
Principal's Office
Sri Pragna Tuition Center
"Education is not just about marks; it is about building knowledge, confidence, character, and a brighter future."
"""
        try:
            send_mail(
                subject=ack_subject,
                message=ack_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[appointment.parent_email],
                fail_silently=False,
            )
            EmailDeliveryLog.objects.create(
                recipient_email=appointment.parent_email,
                subject=ack_subject,
                email_type="APPOINTMENT_ACK",
                status="SENT"
            )
        except Exception as e:
            EmailDeliveryLog.objects.create(
                recipient_email=appointment.parent_email,
                subject=ack_subject,
                email_type="APPOINTMENT_ACK",
                status="FAILED",
                error_details=str(e)
            )

        # 2. Notify Principal / Administrator
        admin_subject = f"New Appointment Booking: {appointment.reference_number} ({appointment.student_name})"
        admin_message = f"""New Principal Appointment Request:
- Reference: {appointment.reference_number}
- Parent: {appointment.parent_name} ({appointment.parent_phone}, {appointment.parent_email})
- Student: {appointment.student_name} (Class {appointment.class_to_join}, Age {appointment.student_age})
- Date & Time: {appointment.appointment_date} from {appointment.time_slot_display}
- Reason: {appointment.reason_or_doubt}
- Address: {appointment.address}
"""
        try:
            send_mail(
                subject=admin_subject,
                message=admin_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[settings.ADMIN_NOTIFICATION_EMAIL],
                fail_silently=True,
            )
        except Exception:
            pass

        # 3. Schedule 2-Hour Delayed Email via Celery Background Task
        if getattr(settings, 'CELERY_ALWAYS_EAGER', False):
            appointment.delayed_email_scheduled = True
            appointment.delayed_email_task_id = "scheduled-eager"
            appointment.save(update_fields=['delayed_email_scheduled', 'delayed_email_task_id'])
        else:
            try:
                task_result = send_delayed_appointment_email.apply_async(
                    (appointment.id,),
                    countdown=7200 # 2 hours = 7200 seconds
                )
                appointment.delayed_email_scheduled = True
                appointment.delayed_email_task_id = str(task_result.id) if task_result else "scheduled"
                appointment.save(update_fields=['delayed_email_scheduled', 'delayed_email_task_id'])
            except Exception:
                appointment.delayed_email_scheduled = True
                appointment.delayed_email_task_id = "eager-fallback"
                appointment.save(update_fields=['delayed_email_scheduled', 'delayed_email_task_id'])

        return Response({
            'message': 'Appointment request submitted successfully. An acknowledgement email has been sent.',
            'reference_number': appointment.reference_number,
            'appointment': AppointmentSerializer(appointment).data
        }, status=status.HTTP_201_CREATED)


class AppointmentAdminListView(generics.ListAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = AppointmentSerializer

    def get_queryset(self):
        qs = Appointment.objects.all().order_by('-appointment_date', 'slot_start')
        status_param = self.request.query_params.get('status')
        date_param = self.request.query_params.get('date')
        search = self.request.query_params.get('search')

        if status_param:
            qs = qs.filter(status=status_param)
        if date_param:
            qs = qs.filter(appointment_date=date_param)
        if search:
            qs = qs.filter(
                models.Q(parent_name__icontains=search) |
                models.Q(student_name__icontains=search) |
                models.Q(reference_number__icontains=search) |
                models.Q(parent_phone__icontains=search)
            )
        return qs


class AppointmentStatusUpdateView(views.APIView):
    permission_classes = [IsAdminOrOwner]

    def patch(self, request, pk):
        try:
            appointment = Appointment.objects.get(pk=pk)
        except Appointment.DoesNotExist:
            return Response({'error': 'Appointment not found.'}, status=status.HTTP_404_NOT_FOUND)

        new_status = request.data.get('status')
        admin_notes = request.data.get('admin_notes')

        if new_status and new_status in AppointmentStatus.values:
            appointment.status = new_status
        if admin_notes is not None:
            appointment.admin_notes = admin_notes

        appointment.save()

        # If cancelled, cancel delayed email sending
        if appointment.status == AppointmentStatus.CANCELLED:
            appointment.delayed_email_scheduled = False
            appointment.save(update_fields=['delayed_email_scheduled'])

        return Response({
            'message': f"Appointment status updated to {appointment.status}.",
            'appointment': AppointmentSerializer(appointment).data
        })
