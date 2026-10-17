from rest_framework import serializers
from .models import FeeStructure, Invoice, Payment, PaymentAllocation

class FeeStructureSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='class_room.name', read_only=True)

    class Meta:
        model = FeeStructure
        fields = '__all__'


class InvoiceSerializer(serializers.ModelSerializer):
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    balance_remaining = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = Invoice
        fields = [
            'id', 'invoice_number', 'student', 'student_roll', 'student_name',
            'period_month', 'period_date', 'amount_due', 'amount_paid',
            'discount_amount', 'balance_remaining', 'due_date', 'status', 'notes'
        ]


class PaymentAllocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentAllocation
        fields = '__all__'


class PaymentSerializer(serializers.ModelSerializer):
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    allocations = PaymentAllocationSerializer(many=True, read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id', 'payment_reference', 'receipt_number', 'student',
            'student_roll', 'student_name', 'invoice', 'amount',
            'payment_date', 'payment_method', 'transaction_id',
            'status', 'remarks', 'created_at', 'allocations'
        ]
        read_only_fields = ['id', 'payment_reference', 'receipt_number', 'created_at']
