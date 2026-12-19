from django.conf import settings


def studio_settings(request):
    return {
        "studio_email": settings.STUDIO_EMAIL,
        "whatsapp_number": settings.WHATSAPP_NUMBER,
        "studio_phone": "7337254526",
        "studio_address": "Anantapur, Andhra Pradesh 515641",
        "studio_weekday_hours": "Monday–Saturday, 6:00 AM–11:00 PM",
        "studio_sunday_hours": "Sunday, 6:00 AM–1:00 PM",
    }
