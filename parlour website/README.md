# Celebrity Salon

A responsive beauty salon website with a Django backend, SQLite database, service menu, appointment requests, contact inquiries, gallery, client stories and Django Admin.

The supplied `frontend/static/images/beauty-reference.png` is used as the full-width homepage hero image. The Celebrity Salon logo is stored at `frontend/static/images/celebrity_salon_option5.png`, and the homepage snowfall is drawn continuously with Canvas in `frontend/static/js/site.js`. Service and gallery photography is loaded from Unsplash URLs and therefore needs an internet connection.

## Requirements

- Python 3.10 or later
- Django 4.2
- Internet access for the Google Fonts and Unsplash images used by the design

## Run on Windows PowerShell

From the `parlour website` folder:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python backend\manage.py migrate
python backend\manage.py createsuperuser
python backend\manage.py runserver
```

Open `http://127.0.0.1:8000/`. Customers create an account from the **My Bookings** navigation link, then sign in before requesting an appointment. Staff can sign in to the Celebrity Salon dashboard at `http://127.0.0.1:8000/staff/login/`; the existing Django Admin remains available at `http://127.0.0.1:8000/admin/` for services, contact inquiries and client stories.

The migrations create a 30-service sample menu, including additional bridal and wedding-day options, and three clearly labeled illustrative reviews. Prices and descriptions are editable examples; review them in Django Admin before accepting real bookings. Published reviews are shown 50 at a time and are not generated to inflate the review count. Add only feedback you have permission to publish.

The studio contact details are set to 7337254526, naidupavan663@gmail.com, and Anantapur, Andhra Pradesh 515641. Hours are Monday–Saturday, 6:00 AM–11:00 PM, and Sunday, 6:00 AM–1:00 PM; festival hours may vary. Booking slots are offered every 30 minutes, Sunday requests after 1:00 PM are rejected, and each date/time slot has a maximum capacity of 20 appointments across services. Booking receipts are marked pending; confirmation or rejection emails are sent when staff updates a request in the dashboard.

## Configuration

SQLite is ready to use and the database file is created at `backend\db.sqlite3`. Copy `.env.example` to `.env` and set environment variables in your shell or hosting environment before deployment. Django does not read `.env` files automatically.

Set `DJANGO_SECRET_KEY` to a private random value and set `DJANGO_DEBUG=False` in production. Startup fails if production mode has no secret key. Add the deployed host to `DJANGO_ALLOWED_HOSTS`. Do not commit credentials.

Booking receipts and staff decision emails are sent to the address entered in the booking form, from `naidupavan663@gmail.com`, with the service, date, time, and booking reference. Final confirmation/rejection messages are sent only after staff changes the appointment status in the dashboard. Gmail SMTP uses the settings in `.env.example`. For Gmail, create an App Password for the sending account and set it locally before starting the server; do not put it in source control:

```powershell
$env:EMAIL_HOST_PASSWORD = "your-gmail-app-password"
python backend\manage.py runserver
```

`.env` files are not loaded automatically by Django. If SMTP is unavailable, the appointment is still saved and the booking confirmation page displays a warning. To change the floating chat's WhatsApp link, set `WHATSAPP_NUMBER` to the country code and number with digits only.

The floating chat provides instant, topic-based answers in the browser. The WhatsApp action opens a prefilled WhatsApp message; automated replies within WhatsApp require a configured WhatsApp Business API/provider and are not included. Booking requests and contact notes are stored in the database and available in Django Admin.

For MySQL, install a compatible MySQL driver, set `DB_ENGINE=mysql` and the `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT` environment variables, then run migrations against that database.

## Project layout

- `frontend/templates/` — Django templates
- `frontend/static/` — CSS, JavaScript and the supplied reference image
- `backend/config/` — Django settings and project routing
- `backend/studio/` — service, booking, inquiry and testimonial models and views
- `backend/manage.py` — Django management entry point

The public service prices, durations and imagery are sample catalog content that a studio administrator should review before launch. Administrators may upload JPG, PNG or WebP service images (up to 5 MB); an image URL can be used instead.
