
import os
import secrets
from pathlib import Path

from dotenv import load_dotenv
from django.core.exceptions import ImproperlyConfigured


# ==========================================================
# BASE DIRECTORY AND ENVIRONMENT VARIABLES
# ==========================================================

BASE_DIR = Path(__file__).resolve().parent.parent.parent

load_dotenv(BASE_DIR / ".env")


# ==========================================================
# DJANGO CONFIGURATION
# ==========================================================

DEBUG = os.environ.get("DJANGO_DEBUG", "True").lower() == "true"

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY")

if not SECRET_KEY and DEBUG:
    SECRET_KEY = secrets.token_urlsafe(50)

if not SECRET_KEY:
    raise ImproperlyConfigured(
        "Set DJANGO_SECRET_KEY before running with DEBUG disabled."
    )


ALLOWED_HOSTS = [
    host.strip()
    for host in os.environ.get(
        "DJANGO_ALLOWED_HOSTS",
        "127.0.0.1,localhost"
    ).split(",")
    if host.strip()
]


# ==========================================================
# INSTALLED APPLICATIONS
# ==========================================================

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    "studio",
]


# ==========================================================
# MIDDLEWARE
# ==========================================================

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# ==========================================================
# URLS AND TEMPLATES
# ==========================================================

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",

        "DIRS": [
            # Backend email templates take priority
            BASE_DIR / "backend" / "studio" / "templates",

            # Keep frontend templates available
            BASE_DIR / "frontend" / "templates",
        ],

        "APP_DIRS": True,

        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
                "studio.context_processors.studio_settings",
            ],
        },
    },
]


WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"


# ==========================================================
# DATABASE CONFIGURATION
# Supports SQLite and MySQL
# ==========================================================

if os.environ.get("DB_ENGINE", "sqlite").lower() == "mysql":

    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.mysql",

            "NAME": os.environ.get(
                "DB_NAME",
                "style_studio"
            ),

            "USER": os.environ.get("DB_USER", ""),

            "PASSWORD": os.environ.get("DB_PASSWORD", ""),

            "HOST": os.environ.get(
                "DB_HOST",
                "127.0.0.1"
            ),

            "PORT": os.environ.get("DB_PORT", "3306"),

            "OPTIONS": {
                "charset": "utf8mb4"
            },
        }
    }

else:

    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",

            "NAME": os.environ.get(
                "DB_NAME",
                str(BASE_DIR / "backend" / "db.sqlite3")
            ),
        }
    }


# ==========================================================
# PASSWORD VALIDATION
# ==========================================================

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"
    },
]


# ==========================================================
# LANGUAGE AND TIMEZONE
# ==========================================================

LANGUAGE_CODE = "en-in"

TIME_ZONE = "Asia/Kolkata"

USE_I18N = True

USE_TZ = True


# ==========================================================
# STATIC FILES
# ==========================================================

STATIC_URL = "/static/"

STATICFILES_DIRS = [
    BASE_DIR / "frontend" / "static",
]

STATIC_ROOT = BASE_DIR / "backend" / "staticfiles"


# ==========================================================
# MEDIA FILES
# ==========================================================

MEDIA_URL = "/media/"

MEDIA_ROOT = BASE_DIR / "backend" / "media"


# ==========================================================
# DEFAULT PRIMARY KEY
# ==========================================================

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# ==========================================================
# EMAIL CONFIGURATION
# ==========================================================

EMAIL_BACKEND = os.environ.get(
    "EMAIL_BACKEND",
    "django.core.mail.backends.console.EmailBackend"
)

EMAIL_HOST = os.environ.get(
    "EMAIL_HOST",
    "smtp.gmail.com"
)

EMAIL_PORT = int(
    os.environ.get("EMAIL_PORT", "587")
)

EMAIL_USE_TLS = os.environ.get(
    "EMAIL_USE_TLS",
    "True"
).lower() == "true"

EMAIL_USE_SSL = os.environ.get(
    "EMAIL_USE_SSL",
    "False"
).lower() == "true"

EMAIL_HOST_USER = os.environ.get(
    "EMAIL_HOST_USER",
    "naidupavan663@gmail.com"
)

EMAIL_HOST_PASSWORD = os.environ.get(
    "EMAIL_HOST_PASSWORD",
    ""
)

EMAIL_TIMEOUT = int(
    os.environ.get("EMAIL_TIMEOUT", "10")
)

DEFAULT_FROM_EMAIL = (
    EMAIL_HOST_USER or "naidupavan663@gmail.com"
)

STUDIO_EMAIL = EMAIL_HOST_USER or "naidupavan663@gmail.com"


# ==========================================================
# WHATSAPP CONFIGURATION
# ==========================================================

WHATSAPP_NUMBER = os.environ.get(
    "WHATSAPP_NUMBER",
    "917337254526"
)


# ==========================================================
# SALON DETAILS
# ==========================================================

STUDIO_NAME = "GLAMORA BEAUTY STUDIO"

STUDIO_ADDRESS = (
    "Near Tower Clock, Ananthapuramu, "
    "Anantapur District, Andhra Pradesh"
)

STUDIO_PHONE = "7337254526"

STUDIO_WORKING_HOURS = {
    "monday_to_saturday": "06:00 AM - 11:00 PM",
    "sunday": "06:00 AM - 01:00 PM",
}
