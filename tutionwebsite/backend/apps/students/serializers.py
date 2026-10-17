from rest_framework import serializers
from .models import StudentProfile, EnrollmentApplication
from apps.academics.models import ClassRoom

class StudentListSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='grade_level.name', read_only=True)
    teacher_name = serializers.CharField(source='assigned_teacher.user.get_full_name', read_only=True)

    class Meta:
        model = StudentProfile
        fields = [
            'id', 'roll_number', 'first_name', 'last_name', 'full_name',
            'gender', 'grade_level', 'class_name', 'parent_name',
            'parent_phone', 'parent_email', 'enrollment_status',
            'agreed_monthly_fee', 'teacher_name', 'admission_date'
        ]


class StudentProfileDetailSerializer(serializers.ModelSerializer):
    class_name = serializers.CharField(source='grade_level.name', read_only=True)
    teacher_name = serializers.CharField(source='assigned_teacher.user.get_full_name', read_only=True)

    class Meta:
        model = StudentProfile
        fields = '__all__'


class EnrollmentApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EnrollmentApplication
        fields = '__all__'
        read_only_fields = ['id', 'application_number', 'status', 'admin_notes', 'created_at', 'updated_at']
