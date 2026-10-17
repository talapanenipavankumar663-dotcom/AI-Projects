from django.urls import path
from .views import (
    FeeStructureListView, InvoiceListView, RecordPaymentView,
    ReceiptDetailView, PaymentListView
)

urlpatterns = [
    path('structures/', FeeStructureListView.as_view(), name='fee-structures'),
    path('invoices/', InvoiceListView.as_view(), name='fee-invoices'),
    path('payments/record/', RecordPaymentView.as_view(), name='fee-record-payment'),
    path('payments/', PaymentListView.as_view(), name='fee-payment-list'),
    path('receipts/<str:receipt_number>/', ReceiptDetailView.as_view(), name='fee-receipt-detail'),
]
