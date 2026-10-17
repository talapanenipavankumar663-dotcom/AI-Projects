# Sri Pragna Tuition Center — Enterprise Educational Platform

A complete, production-ready full-stack tuition center management platform and public web portal for **Sri Pragna Tuition Center**, Ananthapur, Andhra Pradesh.

---

## 1. Institutional Profile & Verified Identity

- **Center Name:** Sri Pragna Tuition Center
- **Established:** 2025
- **Founder & Principal:** Lekkala Venkateshulu
- **Qualifications:** M.A., B.Ed.
- **Teaching Experience:** 20 Years
- **Location:** Near Sai Baba Temple, JNTUA Main Gate, Ananthapur, Andhra Pradesh, India
- **Target Classes:** Class 1 to Class 10 (State Board & Academic Foundation)
- **Tagline:** *Learn with Confidence. Grow with Knowledge. Succeed with Sri Pragna.*
- **Core Motivational Quote:**
  > "Education is not just about marks; it is about building knowledge, confidence, character, and a brighter future."
- **Operating Hours:**
  - Class Sessions: Monday to Sunday: 5:00 PM – 9:30 PM
  - Principal In-Person Appointments: Monday to Sunday: 5:30 PM – 9:30 PM

---

## 2. System Architecture & Tech Stack

```
sri-pragna-tuition-center/
├── frontend/                   # React.js (Vite), React Router v6, Axios, Lucide Icons
│   ├── src/
│   │   ├── api/                # Modular REST API clients with JWT interceptor
│   │   ├── components/         # Accessible UI components (Navbar, Modals, Drawer, Receipts)
│   │   ├── context/            # AuthContext & NotificationContext
│   │   ├── pages/
│   │   │   ├── public/         # Home, About, Classes 1-10, Facilities, Contact
│   │   │   ├── auth/           # Login & Student Self-Registration
│   │   │   ├── student/        # Mobile-First Student Dashboard
│   │   │   ├── teacher/        # Faculty Attendance & Homework Dashboard
│   │   │   └── admin/          # 360° Roll Search, Salary Engine, Reports
│   │   └── styles/             # Blue + White + Purple Gradient Design System
│   └── package.json
├── backend/                    # Python 3.11, Django 4.2, Django REST Framework
│   ├── apps/
│   │   ├── accounts/           # Custom User model, JWT Auth, Audit Logs, Settings
│   │   ├── academics/          # Classes 1-10, Subjects, Courses, Timetables, Media
│   │   ├── students/           # Student profiles, Roll numbers (SP2026-XXX), Enrollments
│   │   ├── teachers/           # Faculty profiles, Qualifications, Assignments
│   │   ├── attendance/         # Class attendance, Duplicate prevention, Leave workflow
│   │   ├── fees/               # Invoicing, UPI/Cash payments, Allocation, Receipts
│   │   ├── payroll/            # Configurable Teacher Salary Calculator
│   │   ├── appointments/       # Principal 5:30-9:30 PM slots, Conflict lock, 2-hr email
│   │   ├── assessments/        # Online quizzes, MCQ auto-grading, Homework grading
│   │   ├── notifications/      # In-app alerts, Red badge, Holidays, Enquiries
│   │   └── reports/            # Real DB analytics, CSV Attendance & Fee exports
│   ├── config/                 # Settings, Celery app, Swagger (drf-yasg), Root URLs
│   ├── tests/                  # 18 Critical Workflow Automated Tests
│   └── manage.py
├── README.md
├── .gitignore
└── .env.example
```

---

## 3. Design System (Blue + White + Purple Gradient)

The visual design system adheres strictly to the required palette:

| Token | Hex Value | Application |
|---|---|---|
| **Primary Blue** | `#2563EB` | Primary buttons, active tabs, brand accents |
| **Deep Navy** | `#0F172A` | Headings, hero headers, contrast cards |
| **Purple** | `#8B5CF6` | Secondary gradient, subject tags, badges |
| **Cyan Accent** | `#06B6D4` | Science/experiment icons, radial orb highlights |
| **Main Background**| `#F8FAFC` | Page body background |
| **White Cards** | `#FFFFFF` | Elevated cards, forms, tables, modals |
| **Text Main** | `#1E293B` | Body text, table data |
| **Muted Text** | `#64748B` | Labels, hints, footnotes |
| **Borders** | `#E2E8F0` | Dividers, input borders, card outlines |
| **Notification** | `#DC2626` | Unread badge, absent markers, overdue status |
| **Success** | `#16A34A` | Present status, paid status, confirm badges |

### Gradient Effects:
- **Hero & Primary CTA:** `linear-gradient(135deg, #2563EB 0%, #8B5CF6 100%)`
- **Radial Lighting:** `radial-gradient(circle at top right, rgba(139, 92, 246, 0.18), transparent 45%)`
- **Accessibility:** Respects device `prefers-reduced-motion` settings.

---

## 4. Mandatory Responsive Design (Mobile-First)

Every screen is fully responsive and tested across viewport widths from **320px to 1920px**:
- **Navigation:** On mobile devices (≤900px), a hamburger toggle slides in a smooth, accessible navigation drawer with backdrop dimming, inert page background, and `Escape` key dismissal.
- **Student Dashboard (Mobile Priority):** First-screen glanceable metrics (Roll number, current grade, live attendance percentage, next class, fee status) and touch-friendly tabs with touch targets $\ge 44\text{px}$.
- **Tables & Records:** Financial records, receipts, and attendance rosters adapt fluidly with horizontal scroll containers and card transformations on small screens.
- **Form Controls:** All inputs have a font size $\ge 16\text{px}$ to prevent browser zooming on iOS/Android devices.

---

## 5. Pre-Configured Demo Accounts

The project includes an institutional seed script (`python backend/manage.py seed_pragna_data`) with authentic demo credentials:

| Role | Email | Password | Access Details |
|---|---|---|---|
| **Admin / Owner** | `admin@sripragnatuition.com` | `AdminSriPragna@2026` | Full Center Oversight, Financials, Salary Engine |
| **Senior Teacher** | `teacher@sripragnatuition.com` | `TeacherPragna@2026` | Classes 8–10 Attendance Marking, Assignments |
| **Student (Demo 1)** | `student@sripragnatuition.com` | `StudentPragna@2026` | Roll No: **SP2026-001** (Class 10) |
| **Student (Demo 2)** | `ananya@sripragnatuition.com` | `StudentPragna@2026` | Roll No: **SP2026-002** (Class 9) |

*A one-click demo login selector is provided on `/login` for rapid evaluation.*

---

## 6. Key Features & Workflows

### A. Non-Intrusive Appointment Booking with the Principal
- A floating bottom banner prompts visitors: *"Have Questions About Your Child's Education? Meet Our Principal."*
- Dismissing the banner minimizes it to a subtle "Meet Principal" badge.
- Clicking **Book an Appointment** opens a 13-field booking modal:
  1. Parent Full Name
  2. Student Full Name
  3. Parent Email Address
  4. Parent Phone Number
  5. Student Gender (Male, Female, Prefer not to say)
  6. Class to Join (Class 1–10)
  7. Student Age
  8. Full Address in Ananthapur
  9. Preferred Date (Must be today or future date)
  10. Time Slot (5:30 PM to 9:30 PM in 30-min intervals)
  11. Reason for appointment or academic doubt
  12. Optional additional message
  13. Privacy consent checkbox
- **Conflict Prevention:** Server-side database transactions verify slot capacity and lock against duplicate concurrent submissions.
- **Email Workflow:** Immediate acknowledgement email dispatched to parent and alert sent to principal.
- **2-Hour Delayed Email:** Celery task `send_delayed_appointment_email` scheduled with a 2-hour delay ($7200\text{s}$) to thank the parent, re-iterate booking reference, and provide advice on bringing the child's latest report card. If the appointment is cancelled by the admin, the delayed task is automatically cancelled.

### B. Student Roll Number 360-Degree Search (Section 9)
In the Admin Dashboard under **Roll Number 360° Search**, entering a student's roll number (e.g., `SP2026-001`) displays:
- Complete personal and guardian profile.
- **Fee & Payment History:** Agreed monthly tuition fee, total amount payable, total paid, outstanding balance, invoice ledger, payment dates, payment method, transaction references, and printable receipt dialog.
- **Attendance History:** Total sessions, present days, absent days, late days, approved leave days, calculated attendance percentage, consecutive absences count, and full historical log.

### C. Teacher Salary Calculation Engine (Section 11)
Administrators can calculate teacher payroll dynamically:
$$\text{Calculated Salary} = \text{Base Monthly Salary} + \text{Bonuses} + \text{Adjustments} - \text{Deductions}$$
- Evaluates actual scheduled working days vs. verified attendance and approved paid leave.
- Unpaid absence deductions computed using daily rate:
  $$\text{Per Day Rate} = \frac{\text{Base Salary}}{\text{Working Days in Month}}$$
- Allows owner review and adjustments before locking the finalized record into `PayrollRecord`.

### D. Interactive Online Quizzes & Auto-Grading (Section 16)
- Students take diagnostic unit tests with randomized multiple-choice questions.
- Frontend timer and responsive radio options.
- Backend validates submitted answers against stored keys, calculates obtained marks and percentage, sets qualitative feedback, and publishes results to the student dashboard. Answer keys are strictly hidden from student-facing endpoints prior to submission.

### E. In-App Notification Center & Holiday Announcements (Section 18)
- Notification bell in header with dynamic red unread count badge.
- Categories: Holidays, Test Schedules, Results, Fee Reminders, General Announcements.
- Admin holiday publisher dispatches instant notifications across target audiences.

---

## 7. Local Development Setup

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm
- MySQL 8.0 (Service running on `localhost:3306`)
- Redis (Optional, for asynchronous Celery worker; synchronous eager fallback active by default in development)

### Step 1: Database Setup
In MySQL:
```sql
CREATE DATABASE sri_pragna_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Step 2: Backend Configuration
```bash
# Navigate to backend directory
cd backend

# (Optional) Activate your virtual environment
python -m venv venv
venv\Scripts\activate   # On Windows

# Install Python requirements
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# Seed institutional verified dataset (Admin, Teachers, Students, Classes 1-10, Slots)
python manage.py seed_pragna_data

# Start Django development server on port 8000
python manage.py runserver 8000
```
*Backend runs at: `http://localhost:8000/`*
*Swagger API Docs: `http://localhost:8000/swagger/`*
*Django Admin: `http://localhost:8000/admin/`*

### Step 3: Frontend Configuration
In a separate terminal:
```bash
# Navigate to frontend directory
cd frontend

# Install npm dependencies
npm install

# Start Vite React development server
npm run dev
```
*Frontend runs at: `http://localhost:5173/`*

---

## 8. Automated Test Suite (18 Critical Workflows Verified)

To execute the automated test suite covering all 18 specified workflows:
```bash
cd backend
python manage.py test tests
```

Verified Test Cases:
1. `test_01_student_registration_and_login`: Student registration, auto-creation of student profile, roll number generation, and JWT login.
2. `test_02_teacher_login_and_role_restrictions`: Teacher authentication and 403 restriction on administrative endpoints.
3. `test_03_admin_protected_access`: Administrator dashboard stats retrieval.
4. `test_04_student_roll_number_uniqueness`: Database integrity check preventing duplicate roll numbers.
5. `test_05_attendance_duplicate_prevention`: Roster marking with conflict and duplicate protection.
6. `test_06_student_attendance_privacy`: Data isolation ensuring students only view their own attendance records.
7. `test_07_fee_payment_creation_and_allocation`: Payment recording, receipt numbering, and invoice allocation.
8. `test_08_outstanding_balance_calculation`: Outstanding balance reconciliation across active invoices.
9. `test_09_salary_calculation_rules`: Teacher salary formula evaluating base salary and attendance.
10. `test_10_appointment_slot_validation_and_conflict`: 5:30–9:30 PM slot booking and duplicate prevention.
11. `test_11_appointment_acknowledgement_email_tracking`: Reference number creation and delivery logging.
12. `test_12_delayed_email_cancellation_behavior`: Cancelling an appointment automatically prevents 2-hour delayed email execution.
13. `test_13_student_leave_request_and_approval`: Leave request submission and administrator approval workflow.
14. `test_14_test_submission_and_result`: Quiz attempt submission, automated MCQ grading, and score publication.
15. `test_15_holiday_notification_delivery`: Publishing holiday announcements and automatic in-app notification creation.
16. `test_16_api_access_permissions`: Denial of unauthorized API requests.
17. `test_17_unauthorized_access_attempts`: Forbidden attempts by students to alter administrative settings.
18. `test_18_password_security_no_plaintext`: Verified PBKDF2 password hashing in database.

---

## 9. Production Deployment Architecture

```
[ Client Browsers (Mobile, Tablet, Laptop) ]
                    │
            HTTPS Requests
                    │
                    ▼
     [ Nginx Reverse Proxy / Cloudflare ]
       ├── /api/*, /admin/*, /swagger/* ──> [ Gunicorn (Django WSGI Application) ]
       └── /* (Static Web Assets) ─────────> [ Production React Build (Vite Dist) ]
                                                   │
                         ┌─────────────────────────┴────────────────────────┐
                         ▼                                                  ▼
             [ MySQL 8.0 Database ]                              [ Redis In-Memory Broker ]
             (sri_pragna_db)                                                │
             - Tables: users, students,                                     ▼
               invoices, payments, receipts,                   [ Celery Worker & Beat ]
               attendance, appointments                         - 2-Hour Delayed Emails
                                                                - Daily Reminder Tasks
```

### Production Checklist:
1. Set `DEBUG=False` in `backend/.env`.
2. Generate a cryptographically secure `SECRET_KEY`.
3. Configure `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS`.
4. Configure real SMTP credentials (`EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`) in `.env`.
5. Run `python manage.py collectstatic` to bundle static assets.
6. Run `npm run build` in `frontend/` and serve `dist/` via Nginx or a static CDN.
7. Launch Celery worker: `celery -A config worker --loglevel=info`.

---

## 10. License & Copyright

Designed and developed for **Sri Pragna Tuition Center**, Ananthapur, Andhra Pradesh, India.
© 2026 Sri Pragna Tuition Center. All rights reserved.
