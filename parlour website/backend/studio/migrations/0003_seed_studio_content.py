from django.db import migrations


SERVICES = [
    ("hair", "Haircut & Styling", "A considered cut and finish shaped around your hair and personal style.", 700, 60, "photo-1522337360788-8b13dee7a37e"),
    ("hair", "Hair Spa", "A deeply conditioning ritual to leave your hair feeling soft and renewed.", 1400, 75, "photo-1562322140-8baeececf3df"),
    ("hair", "Hair Smoothening", "A smoothing service designed to make everyday styling feel effortless.", 5000, 180, "photo-1560869713-7d0a29430803"),
    ("hair", "Hair Coloring", "Personalised colour, applied with care and finished with a glossy blow-dry.", 3500, 150, "photo-1521590832167-7bcbfaa6381f"),
    ("hair", "Hair Straightening", "A sleek, polished finish tailored to your hair and the look you love.", 4500, 180, "photo-1560066984-138dadb4c035"),
    ("hair", "Hair Treatments", "A restorative hair treatment selected to suit your strands and routine.", 1800, 90, "photo-1580618672591-eb180b1a973f"),
    ("skin", "Facial Treatment", "A personalised facial with a gentle cleanse, care and a fresh finish.", 1800, 75, "photo-1616394584738-fc6e612e71b9"),
    ("skin", "Gold Facial", "A nourishing facial ritual with a soft, luminous finish.", 2500, 90, "photo-1570172619644-dfd03ed5d881"),
    ("skin", "Clean-up", "A refreshing cleanse and skin reset, finished with a soothing mask.", 850, 45, "photo-1608248543803-ba4f8c70ae0b"),
    ("skin", "Skin Polishing", "A gentle exfoliation and hydration ritual for smoother-feeling skin.", 1300, 60, "photo-1601049541289-9b1b7bbbfe19"),
    ("skin", "De-tan Treatment", "A cooling, comforting treatment to refresh sun-exposed skin.", 1000, 50, "photo-1611930022073-b7a4ba5fcccd"),
    ("skin", "Face Glow Treatment", "A glow-focused treatment with a cleanse, nourishing care and hydration.", 1600, 60, "photo-1600948836101-f9ffda59d250"),
    ("bridal", "Bridal Makeup", "A thoughtful bridal makeup experience, planned around your day and style.", 12000, 180, "photo-1487412720507-e7ab37603c6f"),
    ("bridal", "Engagement Makeup", "Camera-ready makeup for your engagement, finished with a personal touch.", 7000, 120, "photo-1524504388940-b1c1722653e1"),
    ("bridal", "Reception Makeup", "An elegant reception look created to complement your outfit and occasion.", 10000, 150, "photo-1534528741775-53994a69daeb"),
    ("bridal", "Party Makeup", "A polished, occasion-ready look that still feels entirely like you.", 4500, 90, "photo-1524250502761-1ac6f2e30d43"),
    ("bridal", "HD Makeup", "A refined, long-wear makeup finish for celebrations and special moments.", 9000, 150, "photo-1494790108377-be9c29b29330"),
    ("bridal", "Traditional Makeup", "A classic celebration look, tailored to your preferences and traditions.", 8000, 150, "photo-1515886657613-9f3515b0c78f"),
    ("beauty", "Manicure", "A tidy, relaxing nail-care ritual with shaping and a polished finish.", 900, 45, "photo-1604654894610-df63bc536371"),
    ("beauty", "Pedicure", "A restorative foot-care ritual with a soothing soak and neat finish.", 1100, 60, "photo-1632345031435-8727f6897d53"),
    ("beauty", "Waxing", "A professional waxing service with a gentle, considered approach.", 500, 45, "photo-1610992015732-2449b76344bc"),
    ("beauty", "Threading", "Precise threading for a clean, naturally shaped finish.", 250, 20, "photo-1516975080664-ed2fc6a32937"),
    ("beauty", "Eyebrow Styling", "A personalised brow tidy and shape to frame your features.", 350, 25, "photo-1596462502278-27bfdc403348"),
    ("beauty", "Nail Art", "A little detail for your nails, from a subtle accent to a special design.", 1200, 60, "photo-1512496015851-a90fb38ba796"),
]

TESTIMONIALS = [
    (
        "A studio guest",
        "The whole appointment felt calm and thoughtful. I left feeling refreshed and very much myself.",
        5,
    ),
    (
        "A happy visitor",
        "Such lovely attention to detail, from the first conversation to the finishing touches.",
        5,
    ),
    (
        "A beauty lover",
        "A warm welcome and a look that felt just right for me. I would happily visit again.",
        5,
    ),
]


def seed_content(apps, schema_editor):
    Service = apps.get_model("studio", "Service")
    Testimonial = apps.get_model("studio", "Testimonial")

    for category, name, description, price, duration, image_id in SERVICES:
        Service.objects.update_or_create(
            service_name=name,
            defaults={
                "category": category,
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

    for name, review, rating in TESTIMONIALS:
        Testimonial.objects.get_or_create(
            customer_name=name,
            defaults={
                "review": review,
                "rating": rating,
                "is_demo": True,
                "is_published": True,
            },
        )


def remove_seed_content(apps, schema_editor):
    Service = apps.get_model("studio", "Service")
    Testimonial = apps.get_model("studio", "Testimonial")
    Service.objects.filter(service_name__in=[item[1] for item in SERVICES]).delete()
    Testimonial.objects.filter(customer_name__in=[item[0] for item in TESTIMONIALS]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("studio", "0002_service_image_alter_service_image_url"),
    ]

    operations = [
        migrations.RunPython(seed_content, remove_seed_content),
    ]
