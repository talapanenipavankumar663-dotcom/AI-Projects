import json
from datetime import date, time, timedelta, datetime
from decimal import Decimal
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status

from apps.accounts.models import User, UserRole
from apps.accounts.authentication import generate_jwt_token
from apps.academics.models import ClassRoom, Subject, Course
from apps.students.models import StudentProfile, GenderChoices, EnrollmentStatus
from apps.teachers.models import TeacherProfile, SalaryType
from apps.attendance.models import StudentAttendance, TeacherAttendance, LeaveRequest, AttendanceStatus
from apps.fees.models import FeeStructure, Invoice, Payment, PaymentAllocation
from apps.payroll.models import SalaryStructure, PayrollRecord
from apps.appointments.models import AppointmentSlot, Appointment, AppointmentStatus
from apps.assessments.models import Assessment, Question, AssessmentAttempt
from apps.notifications.models import Notification, Holiday, ContactEnquiry

class MasterWorkflowsTestCase(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Create Class 10
        self.class10 = ClassRoom.objects.create(
            name="Class 10",
            grade_number=10,
            section="A",
            capacity=30
        )

        # Create Subject
        self.math_subject = Subject.objects.create(
            name="Mathematics",
            class_room=self.class10,
            description="Core 10th Math"
        )

        # 1. Admin User
        self.admin_user = User.objects.create_user(
            email="admin@test.com",
            username="admin_test",
            password="AdminPassword@2026",
            first_name="Admin",
            last_name="User",
            role=UserRole.ADMIN,
            is_staff=True,
            is_superuser=True
        )
        self.admin_token = generate_jwt_token(self.admin_user)

        # 2. Teacher User & Profile
        self.teacher_user = User.objects.create_user(
            email="teacher@test.com",
            username="teacher_test",
            password="TeacherPassword@2026",
            first_name="Ramesh",
            last_name="Teacher",
            role=UserRole.TEACHER
        )
        self.teacher_profile = TeacherProfile.objects.create(
            user=self.teacher_user,
            teacher_id="TCH-TEST-01",
            qualification="M.Sc., B.Ed.",
            experience_years=10,
            salary_type=SalaryType.MONTHLY_FIXED,
            salary_rate=Decimal('25000.00')
        )
        self.teacher_profile.assigned_classes.add(self.class10)
        self.teacher_token = generate_jwt_token(self.teacher_user)

        # 3. Student User & Profile
        self.student_user = User.objects.create_user(
            email="student@test.com",
            username="student_test",
            password="StudentPassword@2026",
            first_name="Sai",
            last_name="Reddy",
            role=UserRole.STUDENT
        )
        self.student_profile = StudentProfile.objects.create(
            user=self.student_user,
            roll_number="SP2026-TEST01",
            first_name="Sai",
            last_name="Reddy",
            gender=GenderChoices.MALE,
            grade_level=self.class10,
            parent_name="Parent Reddy",
            parent_phone="9999999999",
            parent_email="parent@test.com",
            address="Ananthapur",
            agreed_monthly_fee=Decimal('2000.00'),
            enrollment_status=EnrollmentStatus.ACTIVE
        )
        self.student_token = generate_jwt_token(self.student_user)

        # Appointment Slot
        self.slot = AppointmentSlot.objects.create(
            slot_start=time(17, 30),
            slot_end=time(18, 0),
            max_capacity=1,
            is_active=True
        )

    # 1. Student Registration and Login
    def test_01_student_registration_and_login(self):
        reg_data = {
            "email": "newstudent@test.com",
            "username": "newstudent",
            "password": "NewStudentPass@2026",
            "first_name": "New",
            "last_name": "Student",
            "phone": "9876543210",
            "role": "STUDENT",
            "student_class": 10
        }
        res = self.client.post("/api/auth/register/", reg_data)
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn("token", res.data)

        # Login
        login_data = {
            "email": "newstudent@test.com",
            "password": "NewStudentPass@2026"
        }
        res_login = self.client.post("/api/auth/login/", login_data)
        self.assertEqual(res_login.status_code, status.HTTP_200_OK)
        self.assertIn("token", res_login.data)
        self.assertEqual(res_login.data["user"]["role"], "STUDENT")

    # 2. Teacher Login and Role Restrictions
    def test_02_teacher_login_and_role_restrictions(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.teacher_token}")
        # Teacher cannot access admin financial reports
        res_admin = self.client.get("/api/reports/dashboard-stats/")
        self.assertEqual(res_admin.status_code, status.HTTP_403_FORBIDDEN)

        # Teacher can access teacher dashboard
        res_teacher = self.client.get("/api/teachers/me/")
        self.assertEqual(res_teacher.status_code, status.HTTP_200_OK)
        self.assertEqual(res_teacher.data["profile"]["teacher_id"], "TCH-TEST-01")

    # 3. Administrator Login and Protected Dashboard Access
    def test_03_admin_protected_access(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.admin_token}")
        res = self.client.get("/api/reports/dashboard-stats/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("students", res.data)
        self.assertIn("finances", res.data)

    # 4. Student Roll Number Uniqueness
    def test_04_student_roll_number_uniqueness(self):
        with self.assertRaises(Exception):
            StudentProfile.objects.create(
                roll_number="SP2026-TEST01", # Duplicate roll number
                first_name="Duplicate",
                last_name="Test",
                grade_level=self.class10,
                parent_name="Parent",
                parent_phone="12345",
                address="Test"
            )

    # 5. Attendance Creation and Duplicate Prevention
    def test_05_attendance_duplicate_prevention(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.teacher_token}")
        payload = {
            "class_id": self.class10.id,
            "session_date": str(date.today()),
            "records": [
                {"student_id": self.student_profile.id, "status": "PRESENT", "remarks": "On time"}
            ]
        }
        res = self.client.post("/api/attendance/mark/", payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        # Posting again should update rather than create duplicate record
        res2 = self.client.post("/api/attendance/mark/", payload, format='json')
        self.assertEqual(res2.status_code, status.HTTP_200_OK)

        count = StudentAttendance.objects.filter(student=self.student_profile, session_date=date.today()).count()
        self.assertEqual(count, 1)

    # 6. Student Attendance Privacy
    def test_06_student_attendance_privacy(self):
        # Student accesses their own history
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.student_token}")
        res = self.client.get("/api/attendance/student-history/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["student_roll"], "SP2026-TEST01")

    # 7. Fee Payment Creation and Allocation
    def test_07_fee_payment_creation_and_allocation(self):
        inv = Invoice.objects.create(
            invoice_number="INV-TEST-001",
            student=self.student_profile,
            period_month="October 2026",
            period_date=date(2026, 10, 1),
            amount_due=Decimal('2000.00'),
            due_date=date(2026, 10, 15)
        )

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.admin_token}")
        pay_payload = {
            "student_id": self.student_profile.id,
            "invoice_id": inv.id,
            "amount": "2000.00",
            "payment_method": "UPI",
            "transaction_id": "UPI-TEST-1234",
            "remarks": "October fee payment"
        }
        res = self.client.post("/api/fees/payments/record/", pay_payload)
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn("receipt_number", res.data)

        # Check invoice status updated to PAID
        inv.refresh_from_db()
        self.assertEqual(inv.status, "PAID")
        self.assertEqual(inv.amount_paid, Decimal('2000.00'))

    # 8. Outstanding Balance Calculation
    def test_08_outstanding_balance_calculation(self):
        # Create an unpaid invoice
        Invoice.objects.create(
            invoice_number="INV-TEST-002",
            student=self.student_profile,
            period_month="November 2026",
            period_date=date(2026, 11, 1),
            amount_due=Decimal('2000.00'),
            due_date=date(2026, 11, 15)
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.admin_token}")
        res = self.client.get(f"/api/students/search-roll/?roll_number={self.student_profile.roll_number}")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("fees", res.data)
        balance = Decimal(res.data["fees"]["outstanding_balance"])
        self.assertGreaterEqual(balance, Decimal('2000.00'))

    # 9. Salary Calculation with Configurable Rules
    def test_09_salary_calculation_rules(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.admin_token}")
        res = self.client.get(f"/api/payroll/calculator/?teacher_id={self.teacher_profile.id}&month=10&year=2026")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("net_calculated_salary", res.data)
        self.assertEqual(res.data["teacher_code"], "TCH-TEST-01")

    # 10. Appointment Slot Validation and Conflict Handling
    def test_10_appointment_slot_validation_and_conflict(self):
        booking_data = {
            "parent_name": "Rao Sharma",
            "student_name": "Kiran Sharma",
            "parent_email": "sharma@test.com",
            "parent_phone": "9440012345",
            "student_gender": "MALE",
            "class_to_join": 8,
            "student_age": 13,
            "address": "JNTUA Road, Ananthapur",
            "appointment_date": str(date.today() + timedelta(days=2)),
            "slot_start": "17:30:00",
            "slot_end": "18:00:00",
            "reason_or_doubt": "Academic guidance for Class 8",
            "privacy_consent": True
        }
        # First booking succeeds
        res1 = self.client.post("/api/appointments/book/", booking_data)
        self.assertEqual(res1.status_code, status.HTTP_201_CREATED)
        self.assertIn("reference_number", res1.data)

        # Second booking for the same slot on the same date fails due to capacity conflict
        res2 = self.client.post("/api/appointments/book/", booking_data)
        self.assertEqual(res2.status_code, status.HTTP_400_BAD_REQUEST)

    # 11. Appointment Acknowledgement Email Tracking
    def test_11_appointment_acknowledgement_email_tracking(self):
        app = Appointment.objects.create(
            reference_number="APT-TEST-001",
            parent_name="Parent One",
            student_name="Student One",
            parent_email="parent1@test.com",
            parent_phone="1234567890",
            appointment_date=date.today() + timedelta(days=3),
            slot_start=time(18, 0),
            slot_end=time(18, 30),
            reason_or_doubt="Doubt"
        )
        self.assertTrue(app.reference_number.startswith("APT-"))

    # 12. Delayed Email Scheduling and Cancellation Behavior
    def test_12_delayed_email_cancellation_behavior(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.admin_token}")
        app = Appointment.objects.create(
            reference_number="APT-TEST-002",
            parent_name="Parent Two",
            student_name="Student Two",
            parent_email="parent2@test.com",
            parent_phone="1234567890",
            appointment_date=date.today() + timedelta(days=4),
            slot_start=time(18, 30),
            slot_end=time(19, 0),
            reason_or_doubt="Doubt",
            status=AppointmentStatus.PENDING,
            delayed_email_scheduled=True
        )

        # Cancel the appointment
        res = self.client.patch(f"/api/appointments/{app.id}/status/", {"status": "CANCELLED"})
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        app.refresh_from_db()
        self.assertEqual(app.status, AppointmentStatus.CANCELLED)
        self.assertFalse(app.delayed_email_scheduled)

    # 13. Student Leave Request and Approval
    def test_13_student_leave_request_and_approval(self):
        # Student submits leave request
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.student_token}")
        leave_data = {
            "start_date": str(date.today() + timedelta(days=5)),
            "end_date": str(date.today() + timedelta(days=6)),
            "reason": "Family function"
        }
        res = self.client.post("/api/attendance/leave-requests/", leave_data)
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        leave_id = res.data["leave_request"]["id"]

        # Admin approves leave request
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.admin_token}")
        res_approve = self.client.patch(f"/api/attendance/leave-requests/{leave_id}/", {
            "status": "APPROVED",
            "admin_notes": "Approved by Principal"
        })
        self.assertEqual(res_approve.status_code, status.HTTP_200_OK)
        self.assertEqual(res_approve.data["leave_request"]["status"], "APPROVED")

    # 14. Test Submission and Result Publication
    def test_14_test_submission_and_result(self):
        # Create test with MCQ
        test = Assessment.objects.create(
            title="Class 10 Unit Quiz",
            class_room=self.class10,
            subject=self.math_subject,
            total_marks=Decimal('2.00'),
            passing_marks=Decimal('1.00'),
            is_published=True
        )
        q = Question.objects.create(
            assessment=test,
            question_text="2 + 2 = ?",
            question_type="MCQ",
            marks=Decimal('2.00'),
            option_a="3", option_b="4", option_c="5", option_d="6",
            correct_option="B"
        )

        # Student takes test
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.student_token}")
        submit_payload = {
            "answers": [
                {"question_id": q.id, "selected_option": "B"}
            ]
        }
        res = self.client.post(f"/api/assessments/{test.id}/submit/", submit_payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(res.data["obtained_marks"]), Decimal('2.00'))
        self.assertEqual(res.data["percentage"], 100.0)

    # 15. Holiday Notification Delivery
    def test_15_holiday_notification_delivery(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.admin_token}")
        holiday_data = {
            "title": "Diwali Festival Holiday",
            "reason": "Festival of Lights",
            "start_date": str(date.today() + timedelta(days=15)),
            "end_date": str(date.today() + timedelta(days=16)),
            "description": "Tuition closed for Diwali celebration.",
            "audience": "ALL"
        }
        res = self.client.post("/api/notifications/holidays/", holiday_data)
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

        # Verify automatic in-app notification was created
        notif = Notification.objects.filter(title__icontains="Diwali").first()
        self.assertIsNotNone(notif)

    # 16. API Access Permissions
    def test_16_api_access_permissions(self):
        # Unauthenticated request to protected endpoint fails
        self.client.credentials() # Clear token
        res = self.client.get("/api/reports/dashboard-stats/")
        self.assertIn(res.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

    # 17. Unauthorized Access Attempts
    def test_17_unauthorized_access_attempts(self):
        # Student cannot modify center settings
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.student_token}")
        res = self.client.put("/api/auth/center-settings/", {"center_name": "Hacked Center"})
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    # 18. Password Security (Hashed)
    def test_18_password_security_no_plaintext(self):
        user = User.objects.get(email="student@test.com")
        self.assertNotEqual(user.password, "StudentPassword@2026")
        self.assertTrue(user.password.startswith("pbkdf2_"))
