import calendar
from datetime import date
from decimal import Decimal
from rest_framework import views, generics, permissions, status
from rest_framework.response import Response

from .models import SalaryStructure, PayrollRecord
from .serializers import SalaryStructureSerializer, PayrollRecordSerializer
from apps.accounts.permissions import IsAdminOrOwner
from apps.teachers.models import TeacherProfile
from apps.attendance.models import TeacherAttendance
from apps.accounts.models import AuditLog

class SalaryStructureListView(generics.ListCreateAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = SalaryStructureSerializer
    queryset = SalaryStructure.objects.select_related('teacher__user').all()


class SalaryCalculatorPreviewView(views.APIView):
    """
    Computes a preview of teacher's salary based on actual attendance records,
    policy rules (working days, present days, approved paid leave, deductions, bonus).
    """
    permission_classes = [IsAdminOrOwner]

    def get(self, request):
        teacher_id = request.query_params.get('teacher_id')
        month = int(request.query_params.get('month', date.today().month))
        year = int(request.query_params.get('year', date.today().year))

        if not teacher_id:
            return Response({'error': 'teacher_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            teacher = TeacherProfile.objects.select_related('user').get(id=teacher_id)
        except TeacherProfile.DoesNotExist:
            return Response({'error': 'Teacher not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Base rate
        struct = SalaryStructure.objects.filter(teacher=teacher, is_active=True).first()
        base_rate = struct.base_amount if struct else teacher.salary_rate
        salary_type = struct.salary_type if struct else teacher.salary_type

        # Working days in month (excluding Sundays)
        _, days_in_month = calendar.monthrange(year, month)
        working_days = 0
        for day in range(1, days_in_month + 1):
            if date(year, month, day).weekday() != 6: # Sunday = 6
                working_days += 1

        # Query teacher attendance
        attendances = TeacherAttendance.objects.filter(
            teacher=teacher,
            date__year=year,
            date__month=month
        )

        present_days = attendances.filter(status='PRESENT').count()
        paid_leave = attendances.filter(status='APPROVED_LEAVE').count()
        absent_days = attendances.filter(status='ABSENT').count()
        sessions = sum([a.sessions_conducted for a in attendances])

        # Per day rate
        per_day_rate = base_rate / Decimal(str(max(1, working_days)))

        # Unpaid absences deduction
        unpaid_absences = max(0, working_days - (present_days + paid_leave)) if attendances.exists() else 0
        deductions = Decimal(str(unpaid_absences)) * per_day_rate if salary_type == 'MONTHLY_FIXED' else Decimal('0.00')

        if salary_type == 'PER_SESSION':
            net_salary = Decimal(str(sessions)) * base_rate
        else:
            net_salary = max(Decimal('0.00'), base_rate - deductions)

        # Round to 2 decimal places
        net_salary = round(net_salary, 2)
        deductions = round(deductions, 2)

        return Response({
            'teacher_id': teacher.id,
            'teacher_code': teacher.teacher_id,
            'teacher_name': teacher.user.get_full_name(),
            'month': month,
            'year': year,
            'pay_period': f"{calendar.month_name[month]} {year}",
            'salary_type': salary_type,
            'base_salary': str(base_rate),
            'working_days': working_days,
            'present_days': present_days,
            'approved_paid_leave': paid_leave,
            'absent_days': absent_days,
            'completed_sessions': sessions,
            'deductions_amount': str(deductions),
            'bonuses_amount': "0.00",
            'adjustments_amount': "0.00",
            'net_calculated_salary': str(net_salary)
        })


class ApprovePayrollView(views.APIView):
    """
    Finalizes and approves payroll record for disbursement.
    """
    permission_classes = [IsAdminOrOwner]

    def post(self, request):
        teacher_id = request.data.get('teacher_id')
        month = int(request.data.get('month', date.today().month))
        year = int(request.data.get('year', date.today().year))
        base_salary = Decimal(str(request.data.get('base_salary', '0.00')))
        bonuses = Decimal(str(request.data.get('bonuses_amount', '0.00')))
        deductions = Decimal(str(request.data.get('deductions_amount', '0.00')))
        adjustments = Decimal(str(request.data.get('adjustments_amount', '0.00')))
        notes = request.data.get('notes', '')

        try:
            teacher = TeacherProfile.objects.get(id=teacher_id)
        except TeacherProfile.DoesNotExist:
            return Response({'error': 'Teacher not found.'}, status=status.HTTP_404_NOT_FOUND)

        pay_period = f"{calendar.month_name[month]} {year}"
        ref = f"PAYROLL-{year}{month:02d}-{teacher.teacher_id}"

        net = max(Decimal('0.00'), base_salary + bonuses + adjustments - deductions)

        record, created = PayrollRecord.objects.update_or_create(
            teacher=teacher,
            month=month,
            year=year,
            defaults={
                'payroll_reference': ref,
                'pay_period': pay_period,
                'base_salary': base_salary,
                'bonuses_amount': bonuses,
                'deductions_amount': deductions,
                'adjustments_amount': adjustments,
                'net_calculated_salary': net,
                'status': 'APPROVED',
                'approved_by': request.user,
                'notes': notes
            }
        )

        AuditLog.objects.create(
            user=request.user,
            action="PAYROLL_APPROVED",
            resource_type="PayrollRecord",
            resource_id=ref,
            details=f"Approved payroll of ₹{net} for {teacher.teacher_id} for {pay_period}."
        )

        return Response({
            'message': f"Payroll approved for {teacher.teacher_id} ({pay_period}).",
            'payroll': PayrollRecordSerializer(record).data
        }, status=status.HTTP_201_CREATED)


class PayrollRecordListView(generics.ListAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = PayrollRecordSerializer

    def get_queryset(self):
        qs = PayrollRecord.objects.select_related('teacher__user').all().order_by('-year', '-month')
        teacher_id = self.request.query_params.get('teacher_id')
        if teacher_id:
            qs = qs.filter(teacher_id=teacher_id)
        return qs
