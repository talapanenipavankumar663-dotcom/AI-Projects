from rest_framework import generics, views, permissions, status
from rest_framework.response import Response
from django.db.models import Sum, Q
from decimal import Decimal
from datetime import date

from .models import StudentProfile, EnrollmentApplication
from .serializers import (
    StudentListSerializer, StudentProfileDetailSerializer, EnrollmentApplicationSerializer
)
from apps.accounts.permissions import IsAdminOrOwner, IsStudentOrAdmin
from apps.attendance.models import StudentAttendance, AttendanceStatus
from apps.fees.models import Invoice, Payment
from apps.assessments.models import AssessmentAttempt
from apps.academics.models import Timetable, StudyMaterial, LiveClass

class StudentListView(generics.ListCreateAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = StudentListSerializer

    def get_queryset(self):
        qs = StudentProfile.objects.select_related('grade_level', 'assigned_teacher__user').all()
        search = self.request.query_params.get('search')
        grade = self.request.query_params.get('grade')
        status_param = self.request.query_params.get('status')

        if search:
            qs = qs.filter(
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(roll_number__icontains=search) |
                Q(parent_name__icontains=search) |
                Q(parent_phone__icontains=search)
            )
        if grade:
            qs = qs.filter(grade_level__grade_number=grade)
        if status_param:
            qs = qs.filter(enrollment_status=status_param)

        return qs


class StudentRollNumberSearchView(views.APIView):
    """
    Authorized Admin 360-Degree Roll Number Search Endpoint.
    Provides complete institutional profile: student details, fee history,
    payment allocations, printable receipt details, and attendance breakdown.
    """
    permission_classes = [IsAdminOrOwner]

    def get(self, request):
        roll_number = request.query_params.get('roll_number', '').strip().upper()
        if not roll_number:
            return Response({'error': 'Please provide a roll_number query parameter.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            student = StudentProfile.objects.select_related('grade_level', 'assigned_teacher__user').get(roll_number=roll_number)
        except StudentProfile.DoesNotExist:
            return Response({'error': f"Student with roll number '{roll_number}' was not found in active records."}, status=status.HTTP_404_NOT_FOUND)

        # 1. Profile Data
        profile_data = StudentProfileDetailSerializer(student).data

        # 2. Fee & Invoicing History
        invoices = Invoice.objects.filter(student=student).order_by('-period_date')
        invoices_data = []
        total_payable = Decimal('0.00')
        total_paid_invoices = Decimal('0.00')

        for inv in invoices:
            total_payable += inv.amount_due - inv.discount_amount
            total_paid_invoices += inv.amount_paid
            invoices_data.append({
                'id': inv.id,
                'invoice_number': inv.invoice_number,
                'period_month': inv.period_month,
                'period_date': inv.period_date.strftime('%Y-%m-%d'),
                'amount_due': str(inv.amount_due),
                'amount_paid': str(inv.amount_paid),
                'discount_amount': str(inv.discount_amount),
                'balance_remaining': str(inv.balance_remaining),
                'due_date': inv.due_date.strftime('%Y-%m-%d'),
                'status': inv.status,
                'notes': inv.notes or ''
            })

        # Payments List
        payments = Payment.objects.filter(student=student).order_by('-payment_date')
        payments_data = []
        total_paid = Decimal('0.00')

        for pay in payments:
            if pay.status == 'PAID':
                total_paid += pay.amount
            payments_data.append({
                'id': pay.id,
                'payment_reference': pay.payment_reference,
                'receipt_number': pay.receipt_number,
                'amount': str(pay.amount),
                'payment_date': pay.payment_date.strftime('%d-%b-%Y'),
                'payment_method': pay.get_payment_method_display(),
                'transaction_id': pay.transaction_id or 'N/A',
                'status': pay.status,
                'remarks': pay.remarks or ''
            })

        outstanding_balance = max(Decimal('0.00'), total_payable - total_paid)

        # 3. Attendance History
        attendance_qs = StudentAttendance.objects.filter(student=student).order_by('-session_date')
        total_sessions = attendance_qs.count()
        present_count = attendance_qs.filter(status=AttendanceStatus.PRESENT).count()
        absent_count = attendance_qs.filter(status=AttendanceStatus.ABSENT).count()
        late_count = attendance_qs.filter(status=AttendanceStatus.LATE).count()
        leave_count = attendance_qs.filter(status=AttendanceStatus.APPROVED_LEAVE).count()

        percentage = 0.0
        if total_sessions > 0:
            percentage = round(((present_count + late_count) / total_sessions) * 100, 1)

        # Calculate consecutive absences
        consecutive_absent = 0
        for rec in attendance_qs[:10]:
            if rec.status == AttendanceStatus.ABSENT:
                consecutive_absent += 1
            else:
                break

        recent_attendance = [
            {
                'id': att.id,
                'date': att.session_date.strftime('%d-%b-%Y'),
                'status': att.status,
                'remarks': att.remarks or ''
            }
            for att in attendance_qs[:30]
        ]

        return Response({
            'student': profile_data,
            'fees': {
                'agreed_monthly_fee': str(student.agreed_monthly_fee),
                'total_payable': str(total_payable),
                'total_paid': str(total_paid),
                'outstanding_balance': str(outstanding_balance),
                'invoices': invoices_data,
                'payments': payments_data,
            },
            'attendance': {
                'total_sessions': total_sessions,
                'present_days': present_count,
                'absent_days': absent_count,
                'late_days': late_count,
                'approved_leave_days': leave_count,
                'attendance_percentage': percentage,
                'consecutive_absences': consecutive_absent,
                'recent_records': recent_attendance,
            }
        })


class StudentMeDashboardView(views.APIView):
    """
    Student-facing self-service dashboard endpoint.
    Strictly isolated: returns ONLY permitted data for the currently authenticated student.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({'error': 'No student profile linked to this account.'}, status=status.HTTP_404_NOT_FOUND)

        student = user.student_profile
        cl = student.grade_level

        # 1. Attendance Summary & percentage
        attendance_qs = StudentAttendance.objects.filter(student=student).order_by('-session_date')
        total_sessions = attendance_qs.count()
        present_count = attendance_qs.filter(status=AttendanceStatus.PRESENT).count()
        absent_count = attendance_qs.filter(status=AttendanceStatus.ABSENT).count()
        late_count = attendance_qs.filter(status=AttendanceStatus.LATE).count()
        leave_count = attendance_qs.filter(status=AttendanceStatus.APPROVED_LEAVE).count()

        percentage = 0.0
        if total_sessions > 0:
            percentage = round(((present_count + late_count) / total_sessions) * 100, 1)

        attendance_list = [
            {
                'date': att.session_date.strftime('%Y-%m-%d'),
                'status': att.status,
                'remarks': att.remarks or ''
            }
            for att in attendance_qs[:60]
        ]

        # 2. Timetable
        timetables = Timetable.objects.filter(class_room=cl).select_related('subject', 'teacher__user')
        timetable_data = [
            {
                'id': tt.id,
                'day': tt.day_of_week,
                'subject': tt.subject.name,
                'teacher': tt.teacher.user.get_full_name() if tt.teacher else 'Tuition Faculty',
                'start_time': tt.start_time.strftime('%I:%M %p'),
                'end_time': tt.end_time.strftime('%I:%M %p'),
                'room': tt.room or 'Classroom'
            }
            for tt in timetables
        ]

        # 3. Published Assessment Results
        attempts = AssessmentAttempt.objects.filter(student=student, is_evaluated=True).select_related('assessment__subject')
        results_data = [
            {
                'id': att.id,
                'assessment_title': att.assessment.title,
                'subject': att.assessment.subject.name,
                'total_marks': str(att.assessment.total_marks),
                'obtained_marks': str(att.obtained_marks),
                'percentage': att.percentage,
                'feedback': att.feedback or '',
                'submitted_at': att.submitted_at.strftime('%d-%b-%Y') if att.submitted_at else 'Submitted'
            }
            for att in attempts
        ]

        # 4. Fee Summary (Student self view)
        invoices = Invoice.objects.filter(student=student).order_by('-period_date')
        payments = Payment.objects.filter(student=student, status='PAID').order_by('-payment_date')
        total_paid = sum([p.amount for p in payments], Decimal('0.00'))
        total_due = sum([i.amount_due - i.discount_amount for i in invoices], Decimal('0.00'))
        balance = max(Decimal('0.00'), total_due - total_paid)

        fee_summary = {
            'agreed_monthly_fee': str(student.agreed_monthly_fee),
            'total_paid': str(total_paid),
            'balance_remaining': str(balance),
            'latest_receipt': payments.first().receipt_number if payments.exists() else 'N/A'
        }

        return Response({
            'profile': {
                'full_name': student.full_name,
                'roll_number': student.roll_number,
                'class_name': cl.name,
                'assigned_teacher': student.assigned_teacher.user.get_full_name() if student.assigned_teacher else 'Principal Office',
            },
            'attendance': {
                'total_sessions': total_sessions,
                'present_days': present_count,
                'absent_days': absent_count,
                'late_days': late_count,
                'leave_days': leave_count,
                'percentage': percentage,
                'records': attendance_list,
            },
            'timetable': timetable_data,
            'results': results_data,
            'fees': fee_summary,
        })


class EnrollmentSubmitView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = EnrollmentApplicationSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        count = EnrollmentApplication.objects.count() + 1
        app_num = f"APP-2026-{count:04d}"
        app_obj = serializer.save(application_number=app_num)

        return Response({
            'message': 'Enrollment application submitted successfully. We will review your application and contact you.',
            'application_number': app_obj.application_number,
            'application': EnrollmentApplicationSerializer(app_obj).data
        }, status=status.HTTP_201_CREATED)


class EnrollmentApplicationListView(generics.ListAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = EnrollmentApplicationSerializer
    queryset = EnrollmentApplication.objects.all().order_by('-created_at')


class EnrollmentApprovalView(views.APIView):
    """
    Administrator endpoint to approve student registration / enrollment applications
    and assign formal institutional roll numbers.
    """
    permission_classes = [IsAdminOrOwner]

    def patch(self, request, pk):
        try:
            app_obj = EnrollmentApplication.objects.get(pk=pk)
        except EnrollmentApplication.DoesNotExist:
            return Response({'error': 'Enrollment application not found.'}, status=status.HTTP_404_NOT_FOUND)

        action = request.data.get('status', 'APPROVED')
        assigned_roll = request.data.get('roll_number')
        admin_notes = request.data.get('admin_notes', '')

        if action not in ['APPROVED', 'REJECTED', 'NEEDS_INFO']:
            return Response({'error': 'Invalid status action.'}, status=status.HTTP_400_BAD_REQUEST)

        app_obj.status = action
        app_obj.admin_notes = admin_notes
        app_obj.save()

        created_student = None
        if action == 'APPROVED':
            from apps.academics.models import ClassRoom
            from apps.accounts.models import User, UserRole

            cl = ClassRoom.objects.filter(grade_number=app_obj.grade_requested).first() or ClassRoom.objects.first()

            if not assigned_roll:
                count = StudentProfile.objects.count() + 1
                assigned_roll = f"SP2026-{count:03d}"

            if StudentProfile.objects.filter(roll_number=assigned_roll).exclude(parent_email=app_obj.email).exists():
                count = StudentProfile.objects.count() + 1
                assigned_roll = f"SP2026-{count:03d}"

            # Create or link User
            user, user_created = User.objects.get_or_create(
                email=app_obj.email.strip().lower(),
                defaults={
                    'username': app_obj.email.split('@')[0],
                    'first_name': app_obj.student_name.split()[0] if app_obj.student_name else 'Student',
                    'last_name': " ".join(app_obj.student_name.split()[1:]) if len(app_obj.student_name.split()) > 1 else "",
                    'phone': app_obj.phone,
                    'role': UserRole.STUDENT,
                }
            )
            if user_created:
                user.set_password('StudentPragna@2026')
                user.save()

            student, _ = StudentProfile.objects.update_or_create(
                user=user,
                defaults={
                    'roll_number': assigned_roll,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'grade_level': cl,
                    'parent_name': app_obj.parent_name,
                    'parent_phone': app_obj.phone,
                    'parent_email': app_obj.email,
                    'address': app_obj.address,
                    'enrollment_status': 'ACTIVE',
                    'agreed_monthly_fee': 1500.00
                }
            )
            created_student = StudentListSerializer(student).data

        return Response({
            'message': f"Enrollment application marked as {action}.",
            'application': EnrollmentApplicationSerializer(app_obj).data,
            'student': created_student
        })


class StudentDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdminOrOwner]
    queryset = StudentProfile.objects.all()
    serializer_class = StudentProfileDetailSerializer
