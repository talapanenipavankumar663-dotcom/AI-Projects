from rest_framework import serializers
from .models import SalaryStructure, PayrollRecord

class SalaryStructureSerializer(serializers.ModelSerializer):
    teacher_name = serializers.CharField(source='teacher.user.get_full_name', read_only=True)
    teacher_id_code = serializers.CharField(source='teacher.teacher_id', read_only=True)

    class Meta:
        model = SalaryStructure
        fields = '__all__'


class PayrollRecordSerializer(serializers.ModelSerializer):
    teacher_name = serializers.CharField(source='teacher.user.get_full_name', read_only=True)
    teacher_id_code = serializers.CharField(source='teacher.teacher_id', read_only=True)

    class Meta:
        model = PayrollRecord
        fields = '__all__'
