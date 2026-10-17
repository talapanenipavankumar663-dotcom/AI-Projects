from rest_framework import serializers
from .models import User, UserRole, CenterSettings, AuditLog

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'phone', 'is_verified', 'created_at']
        read_only_fields = ['id', 'created_at']

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    student_class = serializers.IntegerField(required=False, write_only=True)
    parent_name = serializers.CharField(required=False, write_only=True)
    parent_phone = serializers.CharField(required=False, write_only=True)
    address = serializers.CharField(required=False, write_only=True)

    class Meta:
        model = User
        fields = ['email', 'username', 'first_name', 'last_name', 'phone', 'password', 'role', 'student_class', 'parent_name', 'parent_phone', 'address']

    def create(self, validated_data):
        password = validated_data.pop('password')
        student_class = validated_data.pop('student_class', None)
        parent_name = validated_data.pop('parent_name', '')
        parent_phone = validated_data.pop('parent_phone', '')
        address = validated_data.pop('address', '')

        # Default role for public registration is STUDENT
        role = validated_data.get('role', UserRole.STUDENT)
        if role == UserRole.ADMIN:
            role = UserRole.STUDENT # Prevent self-escalation to ADMIN
        validated_data['role'] = role

        user = User.objects.create_user(**validated_data)
        user.set_password(password)
        user.save()

        # If student role, automatically link or create a StudentProfile
        if role == UserRole.STUDENT:
            from apps.students.models import StudentProfile
            from apps.academics.models import ClassRoom
            grade = student_class or 10
            cl = ClassRoom.objects.filter(grade_number=grade).first()
            if not cl:
                cl = ClassRoom.objects.first()

            # Generate roll number
            count = StudentProfile.objects.count() + 1
            roll = f"SP2026-{count:03d}"

            StudentProfile.objects.create(
                user=user,
                roll_number=roll,
                first_name=user.first_name,
                last_name=user.last_name,
                grade_level=cl,
                parent_name=parent_name or f"{user.first_name}'s Guardian",
                parent_phone=parent_phone or user.phone or "N/A",
                parent_email=user.email,
                address=address or "Ananthapur",
                agreed_monthly_fee=cl.fee_structures.first().amount if cl and cl.fee_structures.exists() else 1500.00
            )

        return user

class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

class CenterSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = CenterSettings
        fields = '__all__'

class AuditLogSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)

    class Meta:
        model = AuditLog
        fields = ['id', 'user', 'user_name', 'action', 'resource_type', 'resource_id', 'ip_address', 'details', 'timestamp']
