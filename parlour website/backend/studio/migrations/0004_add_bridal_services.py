from django.db import migrations


BRIDAL_SERVICES = [
    (
        "Bridal Makeup Trial",
        "Try your bridal look ahead of the celebration and refine the details together.",
        3500,
        90,
        "photo-1487412720507-e7ab37603c6f",
    ),
    (
        "Bridal Hairstyling",
        "A wedding-day hairstyle planned to complement your outfit and chosen makeup.",
        5000,
        120,
        "photo-1522337360788-8b13dee7a37e",
    ),
    (
        "Sangeet Makeup",
        "A celebration-ready makeup look designed for your sangeet evening.",
        6500,
        120,
        "photo-1524504388940-b1c1722653e1",
    ),
    (
        "Haldi & Mehendi Makeup",
        "A fresh, comfortable makeup look for your haldi or mehendi celebration.",
        6000,
        120,
        "photo-1534528741775-53994a69daeb",
    ),
    (
        "Wedding Day Draping",
        "Careful sari or dupatta draping to complete your wedding-day look.",
        2500,
        45,
        "photo-1515886657613-9f3515b0c78f",
    ),
    (
        "Pre-Bridal Care Session",
        "A consultation-led preparation session with services selected to suit you.",
        4000,
        90,
        "photo-1616394584738-fc6e612e71b9",
    ),
]


def add_bridal_services(apps, schema_editor):
    Service = apps.get_model("studio", "Service")
    for name, description, price, duration, image_id in BRIDAL_SERVICES:
        Service.objects.update_or_create(
            service_name=name,
            defaults={
                "category": "bridal",
                "description": description,
                "price": price,
                "duration": duration,
                "image_url": (
                    f"https://images.unsplash.com/{image_id}"
                    "?auto=format&fit=crop&w=900&q=85"
                ),
                "is_available": True,
            },
        )


def remove_bridal_services(apps, schema_editor):
    Service = apps.get_model("studio", "Service")
    Service.objects.filter(service_name__in=[item[0] for item in BRIDAL_SERVICES]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("studio", "0003_seed_studio_content"),
    ]

    operations = [
        migrations.RunPython(add_bridal_services, remove_bridal_services),
    ]
