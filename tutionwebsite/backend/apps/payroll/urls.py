from django.urls import path
from .views import (
    SalaryStructureListView, SalaryCalculatorPreviewView,
    ApprovePayrollView, PayrollRecordListView
)

urlpatterns = [
    path('structures/', SalaryStructureListView.as_view(), name='payroll-structures'),
    path('calculator/', SalaryCalculatorPreviewView.as_view(), name='payroll-calculator'),
    path('approve/', ApprovePayrollView.as_view(), name='payroll-approve'),
    path('records/', PayrollRecordListView.as_view(), name='payroll-records'),
]
