import logging
from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
from datetime import datetime
from apps.notifications.models import EmailDeliveryLog

logger = logging.getLogger(__name__)

@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_delayed_appointment_email(self, appointment_id):
    """
    Sends the 2-hour delayed follow-up email to the parent.
    Checks that the appointment is still valid and not cancelled.
    """
    from apps.appointments.models import Appointment, AppointmentStatus

    try:
        appointment = Appointment.objects.get(id=appointment_id)
    except Appointment.DoesNotExist:
        logger.warning(f"Appointment {appointment_id} not found for delayed email.")
        return False

    # Do not send if appointment was cancelled or is already sent
    if appointment.status == AppointmentStatus.CANCELLED:
        logger.info(f"Delayed email skipped because appointment {appointment.reference_number} was cancelled.")
        return False

    if appointment.delayed_email_sent:
        logger.info(f"Delayed email already sent for appointment {appointment.reference_number}.")
        return True

    subject = f"Appointment Details & Next Steps — Sri Pragna Tuition Center [{appointment.reference_number}]"
    message = f"""Dear {appointment.parent_name},

Thank you once again for scheduling an appointment with Sri Pragna Tuition Center.

We are looking forward to meeting you and your child ({appointment.student_name}) regarding admission into Class {appointment.class_to_join}.

Here is a summary of your scheduled appointment:
- Booking Reference: {appointment.reference_number}
- Scheduled Date: {appointment.appointment_date.strftime('%d-%b-%Y')}
- Time Slot: {appointment.time_slot_display}
- Location: Near Sai Baba Temple, JNTUA Main Gate, Ananthapur, Andhra Pradesh
- With: Lekkala Venkateshulu (Founder & Principal, M.A., B.Ed.)

Please bring your child's most recent school report card or examination sheet so we can understand their learning profile and academic needs.

"Together, let us build a brighter future through education."

Warm regards,
Principal's Office
Sri Pragna Tuition Center
Phone: {getattr(settings, 'CENTER_PHONE', '+91 94400 00000')}
Email: {getattr(settings, 'CENTER_EMAIL', 'contact@sripragnatuition.com')}
"""

    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[appointment.parent_email],
            fail_silently=False,
        )

        appointment.delayed_email_sent = True
        appointment.save(update_fields=['delayed_email_sent'])

        EmailDeliveryLog.objects.create(
            recipient_email=appointment.parent_email,
            subject=subject,
            email_type="DELAYED_APPOINTMENT",
            status="SENT",
            error_details="Delivered successfully via email backend."
        )
        logger.info(f"Delayed email successfully sent for {appointment.reference_number}")
        return True

    except Exception as exc:
        EmailDeliveryLog.objects.create(
            recipient_email=appointment.parent_email,
            subject=subject,
            email_type="DELAYED_APPOINTMENT",
            status="FAILED",
            error_details=str(exc)
        )
        logger.error(f"Failed to deliver delayed email for {appointment.reference_number}: {exc}")
        # Retry with exponential backoff
        raise self.retry(exc=exc)
