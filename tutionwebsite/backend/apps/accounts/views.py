from rest_framework import status, views, permissions, generics
from rest_framework.response import Response
from django.contrib.auth import authenticate
from .models import User, UserRole, CenterSettings, AuditLog
from .serializers import (
    UserSerializer, RegisterSerializer, LoginSerializer,
    CenterSettingsSerializer, AuditLogSerializer
)
from .authentication import generate_jwt_token
from .permissions import IsAdminOrOwner

class RegisterView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            token = generate_jwt_token(user)
            # Create audit log
            AuditLog.objects.create(
                user=user,
                action="USER_REGISTERED",
                resource_type="User",
                resource_id=str(user.id),
                details=f"User registered with email {user.email} as {user.role}"
            )
            return Response({
                'message': 'Registration successful.',
                'token': token,
                'user': UserSerializer(user).data
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        email = serializer.validated_data['email'].strip().lower()
        password = serializer.validated_data['password']

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return Response({'error': 'Invalid email or password.'}, status=status.HTTP_401_UNAUTHORIZED)

        if not user.check_password(password):
            return Response({'error': 'Invalid email or password.'}, status=status.HTTP_401_UNAUTHORIZED)

        if not user.is_active:
            return Response({'error': 'Your account has been deactivated. Contact the administrator.'}, status=status.HTTP_403_FORBIDDEN)

        token = generate_jwt_token(user)

        # Log login
        AuditLog.objects.create(
            user=user,
            action="LOGIN_SUCCESS",
            resource_type="User",
            resource_id=str(user.id),
            details=f"User {user.email} logged in successfully."
        )

        # Add profile info if available
        profile_data = {}
        if user.role == UserRole.STUDENT and hasattr(user, 'student_profile'):
            sp = user.student_profile
            profile_data = {
                'roll_number': sp.roll_number,
                'grade_level': sp.grade_level.name,
                'grade_id': sp.grade_level.id,
            }
        elif user.role == UserRole.TEACHER and hasattr(user, 'teacher_profile'):
            tp = user.teacher_profile
            profile_data = {
                'teacher_id': tp.teacher_id,
                'qualification': tp.qualification,
            }

        return Response({
            'message': 'Login successful.',
            'token': token,
            'user': UserSerializer(user).data,
            'profile': profile_data,
        })


class MeView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        data = UserSerializer(user).data

        profile_data = {}
        if user.role == UserRole.STUDENT and hasattr(user, 'student_profile'):
            sp = user.student_profile
            profile_data = {
                'roll_number': sp.roll_number,
                'grade_level': sp.grade_level.name,
                'grade_id': sp.grade_level.id,
                'parent_name': sp.parent_name,
                'parent_phone': sp.parent_phone,
                'admission_date': sp.admission_date,
                'agreed_monthly_fee': str(sp.agreed_monthly_fee),
            }
        elif user.role == UserRole.TEACHER and hasattr(user, 'teacher_profile'):
            tp = user.teacher_profile
            profile_data = {
                'teacher_id': tp.teacher_id,
                'qualification': tp.qualification,
                'experience_years': tp.experience_years,
                'specialized_subjects': tp.specialized_subjects,
                'salary_type': tp.salary_type,
            }

        return Response({
            'user': data,
            'profile': profile_data,
        })


class CenterSettingsView(views.APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminOrOwner()]

    def get(self, request):
        settings_obj, _ = CenterSettings.objects.get_or_create(id=1)
        serializer = CenterSettingsSerializer(settings_obj)
        return Response(serializer.data)

    def put(self, request):
        settings_obj, _ = CenterSettings.objects.get_or_create(id=1)
        serializer = CenterSettingsSerializer(settings_obj, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AuditLogListView(generics.ListAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = AuditLogSerializer
    queryset = AuditLog.objects.all()
