from rest_framework import serializers
from .models import TeacherProfile
from apps.accounts.serializers import UserSerializer

class TeacherProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    full_name = serializers.CharField(source='user.get_full_name', read_only=True)
    email = serializers.CharField(source='user.email', read_only=True)
    assigned_classes_list = serializers.SerializerMethodField()

    class Meta:
        model = TeacherProfile
        fields = [
            'id', 'teacher_id', 'user', 'full_name', 'email', 'phone',
            'qualification', 'experience_years', 'specialized_subjects',
            'salary_type', 'salary_rate', 'employment_status', 'joining_date',
            'bio', 'assigned_classes_list'
        ]

    def get_assigned_classes_list(self, obj):
        return [{'id': c.id, 'name': c.name} for c in obj.assigned_classes.all()]
