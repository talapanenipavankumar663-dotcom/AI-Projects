from rest_framework import serializers
from .models import StudentAttendance, TeacherAttendance, LeaveRequest, AttendanceStatus

class StudentAttendanceSerializer(serializers.ModelSerializer):
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    class_name = serializers.CharField(source='class_room.name', read_only=True)

    class Meta:
        model = StudentAttendance
        fields = [
            'id', 'student', 'student_roll', 'student_name', 'class_room',
            'class_name', 'session_date', 'status', 'remarks', 'recorded_at'
        ]


class BulkAttendanceEntrySerializer(serializers.Serializer):
    class_id = serializers.IntegerField()
    session_date = serializers.DateField()
    records = serializers.ListField(
        child=serializers.DictField()
    ) # [{'student_id': 1, 'status': 'PRESENT', 'remarks': ''}]


class TeacherAttendanceSerializer(serializers.ModelSerializer):
    teacher_id_code = serializers.CharField(source='teacher.teacher_id', read_only=True)
    teacher_name = serializers.CharField(source='teacher.user.get_full_name', read_only=True)

    class Meta:
        model = TeacherAttendance
        fields = '__all__'


class LeaveRequestSerializer(serializers.ModelSerializer):
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    teacher_name = serializers.CharField(source='teacher.user.get_full_name', read_only=True)

    class Meta:
        model = LeaveRequest
        fields = '__all__'
        read_only_fields = ['id', 'status', 'reviewed_by', 'admin_notes', 'created_at', 'reviewed_at']


class StudentFaceProfileSerializer(serializers.ModelSerializer):
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)

    class Meta:
        from .models import StudentFaceProfile
        model = StudentFaceProfile
        fields = ['id', 'student', 'student_roll', 'student_name', 'is_registered', 'parent_consent', 'consent_given_at', 'updated_at']
        read_only_fields = ['id', 'is_registered', 'updated_at']


class SmartAttendanceLogSerializer(serializers.ModelSerializer):
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)

    class Meta:
        from .models import SmartAttendanceLog
        model = SmartAttendanceLog
        fields = '__all__'
        read_only_fields = ['id', 'created_at']


class ManualAttendanceRequestSerializer(serializers.ModelSerializer):
    student_roll = serializers.CharField(source='student.roll_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    class_name = serializers.CharField(source='student.grade_level.name', read_only=True)

    class Meta:
        from .models import ManualAttendanceRequest
        model = ManualAttendanceRequest
        fields = '__all__'
        read_only_fields = ['id', 'status', 'reviewed_by', 'admin_notes', 'created_at', 'updated_at']
