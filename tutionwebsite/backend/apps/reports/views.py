import csv
from datetime import date
from decimal import Decimal
from django.http import HttpResponse
from django.db.models import Sum, Count, Q
from rest_framework import views, permissions, status
from rest_framework.response import Response

from apps.accounts.permissions import IsAdminOrOwner
from apps.students.models import StudentProfile, EnrollmentApplication
from apps.teachers.models import TeacherProfile
from apps.attendance.models import StudentAttendance, TeacherAttendance, LeaveRequest, AttendanceStatus
from apps.fees.models import Invoice, Payment
from apps.appointments.models import Appointment, AppointmentStatus
from apps.notifications.models import ContactEnquiry, Holiday
from apps.assessments.models import Assessment
from apps.payroll.models import PayrollRecord

class AdminDashboardStatsView(views.APIView):
    """
    Returns verified, real database-backed metrics for the Admin / Center Owner dashboard.
    """
    permission_classes = [IsAdminOrOwner]

    def get(self, request):
        today = date.today()

        # 1. Students Counts
        total_students = StudentProfile.objects.count()
        active_students = StudentProfile.objects.filter(enrollment_status='ACTIVE').count()
        new_admissions_month = StudentProfile.objects.filter(admission_date__month=today.month, admission_date__year=today.year).count()
        pending_enrollments = EnrollmentApplication.objects.filter(status='PENDING').count()

        # 2. Teachers Count
        total_teachers = TeacherProfile.objects.filter(employment_status='ACTIVE').count()

        # 3. Today's Attendance
        today_attendance = StudentAttendance.objects.filter(session_date=today)
        present_today = today_attendance.filter(status=AttendanceStatus.PRESENT).count()
        absent_today = today_attendance.filter(status=AttendanceStatus.ABSENT).count()
        late_today = today_attendance.filter(status=AttendanceStatus.LATE).count()
        leave_today = today_attendance.filter(status=AttendanceStatus.APPROVED_LEAVE).count()

        # 4. Financial Records (Real Totals)
        all_invoices = Invoice.objects.all()
        total_invoiced = sum([inv.amount_due - inv.discount_amount for inv in all_invoices], Decimal('0.00'))

        all_payments = Payment.objects.filter(status='PAID')
        total_fees_collected = sum([p.amount for p in all_payments], Decimal('0.00'))

        # Month collection
        month_payments = all_payments.filter(payment_date__month=today.month, payment_date__year=today.year)
        month_fees_collected = sum([p.amount for p in month_payments], Decimal('0.00'))

        outstanding_balance = max(Decimal('0.00'), total_invoiced - total_fees_collected)

        # 5. Appointments & Enquiries
        upcoming_appointments = Appointment.objects.filter(
            appointment_date__gte=today,
            status__in=[AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]
        ).count()

        pending_enquiries = ContactEnquiry.objects.filter(is_resolved=False).count()
        pending_leaves = LeaveRequest.objects.filter(status='PENDING').count()

        # 6. Upcoming Holidays & Tests
        upcoming_holidays = Holiday.objects.filter(end_date__gte=today).count()
        active_tests = Assessment.objects.filter(is_published=True).count()

        # 7. Class-wise Student Distribution
        class_distribution = []
        for grade_num in range(1, 11):
            c_count = StudentProfile.objects.filter(grade_level__grade_number=grade_num, enrollment_status='ACTIVE').count()
            class_distribution.append({
                'class_name': f"Class {grade_num}",
                'count': c_count
            })

        return Response({
            'students': {
                'total': total_students,
                'active': active_students,
                'new_this_month': new_admissions_month,
                'pending_applications': pending_enrollments,
                'class_distribution': class_distribution
            },
            'teachers': {
                'total_active': total_teachers
            },
            'today_attendance': {
                'marked_records': today_attendance.count(),
                'present': present_today,
                'absent': absent_today,
                'late': late_today,
                'on_leave': leave_today
            },
            'finances': {
                'total_invoiced': str(total_invoiced),
                'total_collected': str(total_fees_collected),
                'this_month_collected': str(month_fees_collected),
                'outstanding_balance': str(outstanding_balance)
            },
            'appointments': {
                'upcoming_count': upcoming_appointments
            },
            'communication': {
                'pending_enquiries': pending_enquiries,
                'pending_leaves': pending_leaves,
                'upcoming_holidays': upcoming_holidays,
                'active_tests': active_tests
            }
        })


class ExportAttendanceCSVView(views.APIView):
    permission_classes = [IsAdminOrOwner]

    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="sri_pragna_attendance.csv"'

        writer = csv.writer(response)
        writer.writerow(['Roll Number', 'Student Name', 'Class', 'Date', 'Status', 'Remarks'])

        records = StudentAttendance.objects.select_related('student__grade_level').all().order_by('-session_date')[:1000]
        for r in records:
            writer.writerow([
                r.student.roll_number,
                r.student.full_name,
                r.student.grade_level.name,
                r.session_date.strftime('%Y-%m-%d'),
                r.status,
                r.remarks or ''
            ])

        return response


class ExportFeesCSVView(views.APIView):
    permission_classes = [IsAdminOrOwner]

    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="sri_pragna_fee_payments.csv"'

        writer = csv.writer(response)
        writer.writerow(['Receipt Number', 'Payment Reference', 'Roll Number', 'Student Name', 'Date', 'Amount', 'Method', 'Status'])

        payments = Payment.objects.select_related('student').all().order_by('-payment_date')[:1000]
        for p in payments:
            writer.writerow([
                p.receipt_number,
                p.payment_reference,
                p.student.roll_number,
                p.student.full_name,
                p.payment_date.strftime('%Y-%m-%d'),
                p.amount,
                p.payment_method,
                p.status
            ])

        return response
