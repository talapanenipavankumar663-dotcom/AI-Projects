from datetime import date, datetime
from decimal import Decimal
from django.db import transaction
from django.db.models import Sum
from rest_framework import views, generics, permissions, status
from rest_framework.response import Response

from .models import FeeStructure, Invoice, Payment, PaymentAllocation
from .serializers import (
    FeeStructureSerializer, InvoiceSerializer, PaymentSerializer, PaymentAllocationSerializer
)
from apps.accounts.permissions import IsAdminOrOwner
from apps.students.models import StudentProfile
from apps.accounts.models import CenterSettings, AuditLog

class FeeStructureListView(generics.ListCreateAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = FeeStructureSerializer
    queryset = FeeStructure.objects.select_related('class_room').all()


class InvoiceListView(generics.ListCreateAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = InvoiceSerializer

    def get_queryset(self):
        qs = Invoice.objects.select_related('student__grade_level').all().order_by('-period_date')
        student_id = self.request.query_params.get('student_id')
        status_param = self.request.query_params.get('status')
        if student_id:
            qs = qs.filter(student_id=student_id)
        if status_param:
            qs = qs.filter(status=status_param)
        return qs

    def create(self, request, *args, **kwargs):
        # Support single invoice or batch generation for a class
        generate_batch = request.data.get('generate_batch', False)
        if generate_batch:
            grade_id = request.data.get('class_id')
            period_month = request.data.get('period_month') # e.g. "November 2026"
            period_date_str = request.data.get('period_date')
            due_date_str = request.data.get('due_date')

            p_date = datetime.strptime(period_date_str, '%Y-%m-%d').date()
            d_date = datetime.strptime(due_date_str, '%Y-%m-%d').date()

            students = StudentProfile.objects.filter(grade_level_id=grade_id, enrollment_status='ACTIVE')
            created_invoices = []

            with transaction.atomic():
                for s in students:
                    count = Invoice.objects.count() + 1
                    inv_num = f"INV-2026-{count:05d}"
                    inv, _ = Invoice.objects.get_or_create(
                        student=s,
                        period_month=period_month,
                        defaults={
                            'invoice_number': inv_num,
                            'period_date': p_date,
                            'due_date': d_date,
                            'amount_due': s.agreed_monthly_fee,
                            'status': 'PENDING',
                            'notes': f"Tuition fee invoice for {period_month}"
                        }
                    )
                    created_invoices.append(inv)

            return Response({
                'message': f"Generated {len(created_invoices)} invoices for {period_month}.",
                'count': len(created_invoices)
            }, status=status.HTTP_201_CREATED)

        # Single invoice creation
        count = Invoice.objects.count() + 1
        inv_num = f"INV-2026-{count:05d}"
        data = request.data.copy()
        data['invoice_number'] = inv_num
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class RecordPaymentView(views.APIView):
    """
    Records an offline or online payment with transaction integrity,
    receipt generation, and payment-to-invoice balance allocation.
    """
    permission_classes = [IsAdminOrOwner]

    def post(self, request):
        student_id = request.data.get('student_id')
        invoice_id = request.data.get('invoice_id')
        amount_val = Decimal(str(request.data.get('amount', '0.00')))
        payment_date_str = request.data.get('payment_date', date.today().strftime('%Y-%m-%d'))
        payment_method = request.data.get('payment_method', 'CASH')
        transaction_id = request.data.get('transaction_id', '')
        remarks = request.data.get('remarks', '')

        if not student_id or amount_val <= 0:
            return Response({'error': 'Valid student_id and positive amount are required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            student = StudentProfile.objects.get(id=student_id)
        except StudentProfile.DoesNotExist:
            return Response({'error': 'Student not found.'}, status=status.HTTP_404_NOT_FOUND)

        try:
            p_date = datetime.strptime(payment_date_str, '%Y-%m-%d').date()
        except ValueError:
            p_date = date.today()

        with transaction.atomic():
            # Generate reference numbers
            p_count = Payment.objects.count() + 1
            pref = f"PAY-2026-{p_count:05d}"
            rref = f"REC-2026-{p_count:05d}"

            invoice = None
            if invoice_id:
                invoice = Invoice.objects.filter(id=invoice_id, student=student).first()

            payment = Payment.objects.create(
                payment_reference=pref,
                receipt_number=rref,
                student=student,
                invoice=invoice,
                amount=amount_val,
                payment_date=p_date,
                payment_method=payment_method,
                transaction_id=transaction_id,
                status='PAID',
                recorded_by=request.user,
                remarks=remarks
            )

            # Allocate payment to invoice(s)
            remaining_to_allocate = amount_val
            target_invoices = [invoice] if invoice else list(Invoice.objects.filter(
                student=student, status__in=['PENDING', 'PARTIALLY_PAID']
            ).order_by('period_date'))

            for inv in target_invoices:
                if not inv or remaining_to_allocate <= Decimal('0.00'):
                    break
                unpaid = inv.balance_remaining
                alloc_amount = min(remaining_to_allocate, unpaid)

                PaymentAllocation.objects.create(
                    payment=payment,
                    invoice=inv,
                    month_covered=inv.period_month,
                    allocated_amount=alloc_amount
                )

                inv.amount_paid += alloc_amount
                if inv.balance_remaining <= Decimal('0.00'):
                    inv.status = 'PAID'
                else:
                    inv.status = 'PARTIALLY_PAID'
                inv.save()

                remaining_to_allocate -= alloc_amount

            AuditLog.objects.create(
                user=request.user,
                action="PAYMENT_RECORDED",
                resource_type="Payment",
                resource_id=rref,
                details=f"Received ₹{amount_val} for {student.roll_number} via {payment_method}. Receipt: {rref}"
            )

        return Response({
            'message': 'Payment recorded and receipt generated successfully.',
            'payment': PaymentSerializer(payment).data,
            'receipt_number': payment.receipt_number
        }, status=status.HTTP_201_CREATED)


class ReceiptDetailView(views.APIView):
    """
    Returns full printable fee receipt details.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, receipt_number):
        try:
            payment = Payment.objects.select_related(
                'student__grade_level', 'recorded_by'
            ).get(receipt_number=receipt_number)
        except Payment.DoesNotExist:
            return Response({'error': 'Receipt not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Student permission check
        if request.user.role == 'STUDENT' and hasattr(request.user, 'student_profile'):
            if payment.student != request.user.student_profile:
                return Response({'error': 'Unauthorized to view this receipt.'}, status=status.HTTP_403_FORBIDDEN)

        center, _ = CenterSettings.objects.get_or_create(id=1)

        allocations = [
            {'month': a.month_covered, 'amount': str(a.allocated_amount)}
            for a in payment.allocations.all()
        ]

        return Response({
            'receipt_number': payment.receipt_number,
            'payment_reference': payment.payment_reference,
            'date': payment.payment_date.strftime('%d-%b-%Y'),
            'student_name': payment.student.full_name,
            'roll_number': payment.student.roll_number,
            'class_name': payment.student.grade_level.name,
            'amount_paid': str(payment.amount),
            'payment_method': payment.get_payment_method_display(),
            'transaction_id': payment.transaction_id or 'N/A',
            'remarks': payment.remarks or '',
            'received_by': payment.recorded_by.get_full_name() if payment.recorded_by else 'Accounts Office',
            'allocations': allocations,
            'center': {
                'name': center.center_name,
                'address': center.location_address,
                'phone': center.contact_phone,
                'email': center.contact_email,
                'principal': center.founder_name,
            }
        })


class PaymentListView(generics.ListAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = PaymentSerializer
    queryset = Payment.objects.select_related('student__grade_level').all().order_by('-payment_date')
