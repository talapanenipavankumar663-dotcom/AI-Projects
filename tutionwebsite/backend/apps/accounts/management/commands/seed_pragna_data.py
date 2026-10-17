from django.core.management.base import BaseCommand
from datetime import date, time, datetime, timedelta
from decimal import Decimal
from apps.accounts.models import User, UserRole, CenterSettings
from apps.academics.models import (
    ClassRoom, Subject, Course, Timetable, StudyMaterial, LiveClass, RecordedLesson
)
from apps.teachers.models import TeacherProfile, SalaryType, EmploymentStatus
from apps.students.models import StudentProfile, GenderChoices, EnrollmentStatus, EnrollmentApplication
from apps.attendance.models import StudentAttendance, TeacherAttendance, LeaveRequest, AttendanceStatus
from apps.fees.models import FeeStructure, Invoice, Payment, PaymentAllocation
from apps.payroll.models import SalaryStructure, PayrollRecord
from apps.appointments.models import AppointmentSlot, Appointment, AppointmentStatus
from apps.assessments.models import Assessment, Question, AssessmentAttempt, AssessmentAnswer, Assignment, MockInterview
from apps.notifications.models import Notification, NotificationCategory, TargetAudience, Holiday, ContactEnquiry

class Command(BaseCommand):
    help = 'Seeds genuine institutional data for Sri Pragna Tuition Center'

    def handle(self, *args, **options):
        self.stdout.write("Seeding Sri Pragna Tuition Center verified dataset...")

        # 1. Center Settings
        settings_obj, _ = CenterSettings.objects.get_or_create(id=1)
        settings_obj.center_name = "Sri Pragna Tuition Center"
        settings_obj.tagline = "Learn with Confidence. Grow with Knowledge. Succeed with Sri Pragna."
        settings_obj.motivational_quote = "Education is not just about marks; it is about building knowledge, confidence, character, and a brighter future."
        settings_obj.established_year = 2025
        settings_obj.founder_name = "Lekkala Venkateshulu"
        settings_obj.founder_qualification = "M.A., B.Ed."
        settings_obj.founder_experience = "20 years"
        settings_obj.location_address = "Near Sai Baba Temple, JNTUA Main Gate, Ananthapur, Andhra Pradesh, India"
        settings_obj.contact_phone = "+91 94400 00000"
        settings_obj.contact_email = "contact@sripragnatuition.com"
        settings_obj.opening_hours = "Monday to Sunday: 5:00 PM – 9:30 PM"
        settings_obj.appointment_hours = "Monday to Sunday: 5:30 PM – 9:30 PM"
        settings_obj.maps_embed_url = "https://maps.google.com/maps?q=JNTUA+Main+Gate+Sai+Baba+Temple+Anantapur+Andhra+Pradesh&t=&z=15&ie=UTF8&iwloc=&output=embed"
        settings_obj.save()

        # 2. Appointment Slots (5:30 PM to 9:30 PM in 30-min intervals)
        slots = [
            (time(17, 30), time(18, 0)),
            (time(18, 0), time(18, 30)),
            (time(18, 30), time(19, 0)),
            (time(19, 0), time(19, 30)),
            (time(19, 30), time(20, 0)),
            (time(20, 0), time(20, 30)),
            (time(20, 30), time(21, 0)),
            (time(21, 0), time(21, 30)),
        ]
        for start_t, end_t in slots:
            AppointmentSlot.objects.get_or_create(
                slot_start=start_t,
                slot_end=end_t,
                defaults={'max_capacity': 1, 'is_active': True}
            )

        # 3. Create Administrator User
        admin_user, _ = User.objects.get_or_create(
            email="admin@sripragnatuition.com",
            defaults={
                'username': "admin",
                'first_name': "Lekkala",
                'last_name': "Venkateshulu",
                'role': UserRole.ADMIN,
                'phone': "+91 94400 00000",
                'is_staff': True,
                'is_superuser': True,
                'is_verified': True,
                'is_active': True,
            }
        )
        admin_user.set_password("AdminSriPragna@2026")
        admin_user.role = UserRole.ADMIN
        admin_user.is_staff = True
        admin_user.is_superuser = True
        admin_user.save()

        # 4. Create Classes 1 to 10
        classes = {}
        for grade in range(1, 11):
            cl, _ = ClassRoom.objects.get_or_create(
                grade_number=grade,
                section='A',
                defaults={
                    'name': f"Class {grade}",
                    'room_number': f"R-{grade}",
                    'capacity': 25,
                    'is_active': True
                }
            )
            classes[grade] = cl

            # Add default FeeStructure for this class
            monthly_fee = Decimal('1000.00') + Decimal(str(grade * 100)) # e.g. Class 1 = 1100, Class 10 = 2000
            FeeStructure.objects.get_or_create(
                class_room=cl,
                name="Standard Monthly Tuition",
                defaults={
                    'amount': monthly_fee,
                    'frequency': 'MONTHLY',
                    'is_active': True
                }
            )

        # 5. Create Subjects for all classes
        subjects_data = ['Mathematics', 'Physical Science', 'Biological Science', 'English', 'Telugu', 'Social Studies']
        for grade, cl in classes.items():
            for sub_name in subjects_data:
                Subject.objects.get_or_create(
                    name=sub_name,
                    class_room=cl,
                    defaults={'description': f"Comprehensive curriculum for {sub_name} (Class {grade})"}
                )

        # 6. Teachers
        # Teacher 1: Mathematics & Sciences (Senior Teacher)
        teacher_user_1, _ = User.objects.get_or_create(
            email="teacher@sripragnatuition.com",
            defaults={
                'username': "ramesh_teacher",
                'first_name': "Ramesh",
                'last_name': "Babu",
                'role': UserRole.TEACHER,
                'phone': "+91 98480 12345",
                'is_verified': True,
                'is_active': True,
            }
        )
        teacher_user_1.set_password("TeacherPragna@2026")
        teacher_user_1.role = UserRole.TEACHER
        teacher_user_1.save()

        teacher_prof_1, _ = TeacherProfile.objects.get_or_create(
            user=teacher_user_1,
            defaults={
                'teacher_id': "TCH-001",
                'qualification': "M.Sc. (Maths), B.Ed.",
                'experience_years': 12,
                'specialized_subjects': "Mathematics, Physical Science",
                'phone': "+91 98480 12345",
                'bio': "Experienced high-school mathematics and science educator specializing in concept mastery and state board excellence.",
                'salary_type': SalaryType.MONTHLY_FIXED,
                'salary_rate': Decimal('28000.00'),
                'employment_status': EmploymentStatus.ACTIVE
            }
        )
        teacher_prof_1.assigned_classes.set([classes[8], classes[9], classes[10]])

        # Salary Structure for Teacher 1
        SalaryStructure.objects.get_or_create(
            teacher=teacher_prof_1,
            defaults={
                'salary_type': 'MONTHLY_FIXED',
                'base_amount': Decimal('28000.00'),
                'is_active': True
            }
        )

        # 7. Courses
        math_10 = Subject.objects.get(class_room=classes[10], name='Mathematics')
        sci_10 = Subject.objects.get(class_room=classes[10], name='Physical Science')
        eng_10 = Subject.objects.get(class_room=classes[10], name='English')

        course_math, _ = Course.objects.get_or_create(
            title="Class 10 Board Mathematics Intensive",
            class_room=classes[10],
            subject=math_10,
            defaults={
                'teacher': teacher_prof_1,
                'description': "Complete syllabus coverage, daily problem solving, weekend mock tests, and board exam revision.",
                'start_date': date(2026, 6, 1),
                'end_date': date(2027, 4, 30),
                'fee_amount': Decimal('2000.00'),
                'payment_frequency': 'MONTHLY',
                'available_seats': 25,
                'status': 'ONGOING'
            }
        )

        course_sci, _ = Course.objects.get_or_create(
            title="Class 10 Science Practical & Theory",
            class_room=classes[10],
            subject=sci_10,
            defaults={
                'teacher': teacher_prof_1,
                'description': "Physics and Chemistry experiments, visual concept explanations, and practical application workshops.",
                'start_date': date(2026, 6, 1),
                'end_date': date(2027, 4, 30),
                'fee_amount': Decimal('1800.00'),
                'payment_frequency': 'MONTHLY',
                'available_seats': 25,
                'status': 'ONGOING'
            }
        )

        # Timetable for Class 10
        Timetable.objects.get_or_create(
            class_room=classes[10],
            subject=math_10,
            day_of_week='MONDAY',
            defaults={
                'teacher': teacher_prof_1,
                'start_time': time(17, 30),
                'end_time': time(18, 45),
                'room': "Room 101"
            }
        )
        Timetable.objects.get_or_create(
            class_room=classes[10],
            subject=sci_10,
            day_of_week='TUESDAY',
            defaults={
                'teacher': teacher_prof_1,
                'start_time': time(17, 30),
                'end_time': time(18, 45),
                'room': "Science Lab"
            }
        )

        # 8. Students
        # Student 1: Primary Demo Student
        student_user_1, _ = User.objects.get_or_create(
            email="student@sripragnatuition.com",
            defaults={
                'username': "sai_krishna",
                'first_name': "Sai Krishna",
                'last_name': "Reddy",
                'role': UserRole.STUDENT,
                'phone': "+91 99890 54321",
                'is_verified': True,
                'is_active': True,
            }
        )
        student_user_1.set_password("StudentPragna@2026")
        student_user_1.role = UserRole.STUDENT
        student_user_1.save()

        student_prof_1, _ = StudentProfile.objects.get_or_create(
            roll_number="SP2026-001",
            defaults={
                'user': student_user_1,
                'first_name': "Sai Krishna",
                'last_name': "Reddy",
                'date_of_birth': date(2011, 5, 14),
                'gender': GenderChoices.MALE,
                'grade_level': classes[10],
                'parent_name': "Srinivasa Reddy",
                'parent_phone': "+91 99890 54321",
                'parent_email': "srinivasa.reddy@example.com",
                'address': "Plot 42, Sai Nagar, Near JNTUA, Ananthapur, AP",
                'admission_date': date(2026, 6, 10),
                'enrollment_status': EnrollmentStatus.ACTIVE,
                'assigned_teacher': teacher_prof_1,
                'agreed_monthly_fee': Decimal('2000.00'),
                'notes': "Attentive student aiming for state rank in 10th board exams."
            }
        )

        # Student 2: Second Student
        student_user_2, _ = User.objects.get_or_create(
            email="ananya@sripragnatuition.com",
            defaults={
                'username': "ananya_sharma",
                'first_name': "Ananya",
                'last_name': "Sharma",
                'role': UserRole.STUDENT,
                'phone': "+91 98765 43210",
                'is_verified': True,
                'is_active': True,
            }
        )
        student_user_2.set_password("StudentPragna@2026")
        student_user_2.role = UserRole.STUDENT
        student_user_2.save()

        student_prof_2, _ = StudentProfile.objects.get_or_create(
            roll_number="SP2026-002",
            defaults={
                'user': student_user_2,
                'first_name': "Ananya",
                'last_name': "Sharma",
                'date_of_birth': date(2012, 8, 22),
                'gender': GenderChoices.FEMALE,
                'grade_level': classes[9],
                'parent_name': "K. V. Sharma",
                'parent_phone': "+91 98765 43210",
                'parent_email': "kvsharma@example.com",
                'address': "Flat 204, Gayatri Residency, Ananthapur, AP",
                'admission_date': date(2026, 6, 12),
                'enrollment_status': EnrollmentStatus.ACTIVE,
                'assigned_teacher': teacher_prof_1,
                'agreed_monthly_fee': Decimal('1800.00'),
            }
        )

        # Student 3
        student_prof_3, _ = StudentProfile.objects.get_or_create(
            roll_number="SP2026-003",
            defaults={
                'first_name': "Mohammed",
                'last_name': "Farhan",
                'date_of_birth': date(2011, 3, 18),
                'gender': GenderChoices.MALE,
                'grade_level': classes[10],
                'parent_name': "M. A. Farhan",
                'parent_phone': "+91 94411 22334",
                'parent_email': "farhan.parent@example.com",
                'address': "Old Town, Ananthapur, AP",
                'admission_date': date(2026, 6, 15),
                'enrollment_status': EnrollmentStatus.ACTIVE,
                'assigned_teacher': teacher_prof_1,
                'agreed_monthly_fee': Decimal('2000.00'),
            }
        )

        # 9. Attendance Records for past 10 days for Student 1
        today = date.today()
        statuses = [
            AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, AttendanceStatus.PRESENT,
            AttendanceStatus.PRESENT, AttendanceStatus.LATE, AttendanceStatus.PRESENT,
            AttendanceStatus.PRESENT, AttendanceStatus.PRESENT, AttendanceStatus.APPROVED_LEAVE,
            AttendanceStatus.PRESENT
        ]
        for i, st in enumerate(statuses):
            d = today - timedelta(days=(10 - i))
            StudentAttendance.objects.get_or_create(
                student=student_prof_1,
                session_date=d,
                defaults={
                    'class_room': classes[10],
                    'status': st,
                    'marked_by': teacher_user_1,
                    'remarks': "Daily classroom session" if st == AttendanceStatus.PRESENT else "On medical leave"
                }
            )

        # Teacher Attendance for past 10 days
        for i in range(10):
            d = today - timedelta(days=(10 - i))
            TeacherAttendance.objects.get_or_create(
                teacher=teacher_prof_1,
                date=d,
                defaults={
                    'status': 'PRESENT',
                    'check_in_time': time(17, 15),
                    'check_out_time': time(21, 30),
                    'sessions_conducted': 3,
                    'recorded_by': admin_user
                }
            )

        # 10. Fees & Invoices
        # Invoice for October 2026
        inv_oct, _ = Invoice.objects.get_or_create(
            invoice_number="INV-2026-001",
            defaults={
                'student': student_prof_1,
                'period_month': "October 2026",
                'period_date': date(2026, 10, 1),
                'amount_due': Decimal('2000.00'),
                'amount_paid': Decimal('2000.00'),
                'discount_amount': Decimal('0.00'),
                'due_date': date(2026, 10, 10),
                'status': 'PAID',
                'notes': "Regular tuition fee for October 2026"
            }
        )

        # Payment for October
        pay_oct, _ = Payment.objects.get_or_create(
            payment_reference="PAY-2026-10-001",
            defaults={
                'receipt_number': "REC-2026-0001",
                'student': student_prof_1,
                'invoice': inv_oct,
                'amount': Decimal('2000.00'),
                'payment_date': date(2026, 10, 5),
                'payment_method': 'UPI',
                'transaction_id': "UPI2026100588231",
                'status': 'PAID',
                'recorded_by': admin_user,
                'remarks': "Monthly fee received via PhonePe UPI"
            }
        )
        PaymentAllocation.objects.get_or_create(
            payment=pay_oct,
            invoice=inv_oct,
            defaults={
                'month_covered': "October 2026",
                'allocated_amount': Decimal('2000.00')
            }
        )

        # Invoice for November 2026 (Pending/Advance)
        Invoice.objects.get_or_create(
            invoice_number="INV-2026-002",
            defaults={
                'student': student_prof_1,
                'period_month': "November 2026",
                'period_date': date(2026, 11, 1),
                'amount_due': Decimal('2000.00'),
                'amount_paid': Decimal('0.00'),
                'discount_amount': Decimal('0.00'),
                'due_date': date(2026, 11, 10),
                'status': 'PENDING',
                'notes': "Regular tuition fee for November 2026"
            }
        )

        # 11. Study Material
        StudyMaterial.objects.get_or_create(
            title="Class 10 Mathematics: Polynomials Formula Sheet & Key Concepts",
            class_room=classes[10],
            subject=math_10,
            defaults={
                'uploaded_by': teacher_user_1,
                'file_url': "https://example.com/materials/class10_math_polynomials.pdf",
                'description': "Quick revision summary containing standard forms, roots relations, and 50 practice questions.",
                'is_published': True
            }
        )
        StudyMaterial.objects.get_or_create(
            title="Class 10 Physics: Reflection and Refraction Mind Map",
            class_room=classes[10],
            subject=sci_10,
            defaults={
                'uploaded_by': teacher_user_1,
                'file_url': "https://example.com/materials/class10_physics_optics.pdf",
                'description': "Ray diagrams and mirror formula quick revision notes.",
                'is_published': True
            }
        )

        # 12. Live Class
        LiveClass.objects.get_or_create(
            title="Special Weekend Doubt Clearing Session - Mathematics",
            class_room=classes[10],
            subject=math_10,
            defaults={
                'teacher': teacher_prof_1,
                'scheduled_at': datetime.now() + timedelta(days=2),
                'duration_minutes': 60,
                'meeting_url': "https://meet.google.com/abc-prag-xyz",
                'instructions': "Keep your textbook and question notebook ready. We will solve previous years' board questions.",
                'status': 'SCHEDULED'
            }
        )

        # 13. Recorded Lesson
        RecordedLesson.objects.get_or_create(
            title="Quadratic Equations: Complete Derivation of Quadratic Formula",
            class_room=classes[10],
            subject=math_10,
            defaults={
                'teacher': teacher_prof_1,
                'video_url': "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                'duration_minutes': 45,
                'description': "Detailed step-by-step algebraic derivation and application to real-world word problems."
            }
        )

        # 14. Assessment & Quiz
        quiz, _ = Assessment.objects.get_or_create(
            title="Class 10 Mathematics: Diagnostic Concept Check",
            class_room=classes[10],
            subject=math_10,
            defaults={
                'created_by': teacher_user_1,
                'assessment_type': 'QUIZ',
                'duration_minutes': 20,
                'total_marks': Decimal('10.00'),
                'passing_marks': Decimal('4.00'),
                'is_published': True,
                'instructions': "Answer all 5 multiple choice questions. Each question carries 2 marks."
            }
        )

        # Questions
        questions_data = [
            ("If a polynomial p(x) has zeroes 3 and -4, what is the quadratic polynomial?", "x² + x - 12", "x² - x - 12", "x² + 7x - 12", "x² - 7x + 12", "A", 2),
            ("What is the discriminant of the equation 2x² - 4x + 3 = 0?", "16", "-8", "8", "-16", "B", 2),
            ("The n-th term of an arithmetic progression is given by:", "a + (n-1)d", "a + nd", "na + d", "a - (n-1)d", "A", 2),
            ("What is the distance of the point P(3, 4) from the origin?", "7", "1", "5", "25", "C", 2),
            ("If sin θ = 3/5, what is the value of cos θ (for acute angle θ)?", "4/5", "5/4", "3/4", "5/3", "A", 2),
        ]
        for idx, (q_txt, oa, ob, oc, od, ans, marks) in enumerate(questions_data, start=1):
            Question.objects.get_or_create(
                assessment=quiz,
                order=idx,
                defaults={
                    'question_text': q_txt,
                    'question_type': 'MCQ',
                    'marks': Decimal(str(marks)),
                    'option_a': oa,
                    'option_b': ob,
                    'option_c': oc,
                    'option_d': od,
                    'correct_option': ans
                }
            )

        # Sample attempt for Student 1
        att, _ = AssessmentAttempt.objects.get_or_create(
            assessment=quiz,
            student=student_prof_1,
            defaults={
                'submitted_at': datetime.now() - timedelta(days=1),
                'obtained_marks': Decimal('8.00'),
                'is_evaluated': True,
                'feedback': "Excellent understanding of algebraic concepts! Review Question 2 discriminant calculation."
            }
        )

        # 15. Assignment
        Assignment.objects.get_or_create(
            title="Trigonometry Heights and Distances Problem Set",
            class_room=classes[10],
            subject=math_10,
            defaults={
                'teacher': teacher_prof_1,
                'description': "Solve 10 textbook word problems involving angles of elevation and depression with neat diagrams.",
                'due_date': date.today() + timedelta(days=5),
                'total_marks': Decimal('20.00'),
                'attachment_url': "https://example.com/assignments/trigo_practice.pdf"
            }
        )

        # 16. Holiday Announcement
        Holiday.objects.get_or_create(
            title="Dasara Holiday Announcement",
            defaults={
                'reason': "Dasara / Vijayadashami Festival",
                'start_date': date(2026, 10, 19),
                'end_date': date(2026, 10, 24),
                'description': "The tuition center will remain closed on the announced Dasara holidays. Regular classes will resume on Monday, 26-Oct-2026.",
                'audience': 'ALL'
            }
        )

        # 17. System Notifications
        Notification.objects.get_or_create(
            title="Welcome to Sri Pragna Tuition Center Academic Portal",
            defaults={
                'message': "Students and teachers can now track timetables, homework assignments, test scores, and attendance in real time.",
                'category': NotificationCategory.ANNOUNCEMENT,
                'target_role': TargetAudience.ALL,
                'created_by': admin_user
            }
        )
        Notification.objects.get_or_create(
            title="Class 10 Diagnostic Math Test Published",
            defaults={
                'message': "The 20-minute diagnostic test for Class 10 is active. Please complete before Sunday evening.",
                'category': NotificationCategory.UPCOMING_TEST,
                'target_role': TargetAudience.STUDENT,
                'created_by': teacher_user_1
            }
        )

        # 18. Sample Appointment with Principal
        Appointment.objects.get_or_create(
            reference_number="APT-20261016-001",
            defaults={
                'parent_name': "Chandra Sekhar",
                'student_name': "Pooja Sekhar",
                'parent_email': "chandrasekhar@example.com",
                'parent_phone': "+91 94401 88990",
                'student_gender': "FEMALE",
                'class_to_join': 8,
                'student_age': 13,
                'address': "Near Sai Baba Temple, JNTUA Road, Ananthapur",
                'appointment_date': date.today() + timedelta(days=1),
                'slot_start': time(18, 0),
                'slot_end': time(18, 30),
                'reason_or_doubt': "Discussion regarding mathematics foundations and science experiment sessions for Class 8.",
                'status': AppointmentStatus.CONFIRMED,
                'admin_notes': "Confirmed by Principal Office. Please bring student's recent school progress card."
            }
        )

        self.stdout.write(self.style.SUCCESS("Sri Pragna Tuition Center dataset seeded successfully!"))
