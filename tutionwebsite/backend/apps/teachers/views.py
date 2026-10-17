from rest_framework import generics, views, permissions, status
from rest_framework.response import Response
from .models import TeacherProfile
from .serializers import TeacherProfileSerializer
from apps.accounts.permissions import IsAdminOrOwner
from apps.students.models import StudentProfile
from apps.academics.models import Timetable, Subject
from apps.attendance.models import TeacherAttendance

class TeacherListView(generics.ListCreateAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = TeacherProfileSerializer
    queryset = TeacherProfile.objects.select_related('user').prefetch_related('assigned_classes').all()


class TeacherMeDashboardView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if not hasattr(user, 'teacher_profile'):
            return Response({'error': 'No teacher profile linked to this user account.'}, status=status.HTTP_404_NOT_FOUND)

        teacher = user.teacher_profile
        assigned_classes = teacher.assigned_classes.all()

        # Assigned students roster
        students_roster = StudentProfile.objects.filter(
            grade_level__in=assigned_classes,
            enrollment_status='ACTIVE'
        ).select_related('grade_level').order_by('grade_level__grade_number', 'roll_number')

        roster_data = [
            {
                'id': s.id,
                'roll_number': s.roll_number,
                'full_name': s.full_name,
                'class_name': s.grade_level.name,
                'class_id': s.grade_level.id,
                'parent_phone': s.parent_phone,
            }
            for s in students_roster
        ]

        # Timetable
        timetables = Timetable.objects.filter(teacher=teacher).select_related('class_room', 'subject')
        timetable_data = [
            {
                'id': tt.id,
                'class_name': tt.class_room.name,
                'class_id': tt.class_room.id,
                'subject': tt.subject.name,
                'day': tt.day_of_week,
                'start_time': tt.start_time.strftime('%I:%M %p'),
                'end_time': tt.end_time.strftime('%I:%M %p'),
                'room': tt.room or 'Main Classroom'
            }
            for tt in timetables
        ]

        # Teacher's own attendance records
        att_qs = TeacherAttendance.objects.filter(teacher=teacher).order_by('-date')
        att_data = [
            {
                'date': a.date.strftime('%d-%b-%Y'),
                'status': a.status,
                'check_in': a.check_in_time.strftime('%I:%M %p') if a.check_in_time else 'N/A',
                'sessions': a.sessions_conducted
            }
            for a in att_qs[:15]
        ]

        return Response({
            'profile': TeacherProfileSerializer(teacher).data,
            'assigned_classes': [{'id': c.id, 'name': c.name, 'grade_number': c.grade_number} for c in assigned_classes],
            'student_roster': roster_data,
            'timetable': timetable_data,
            'attendance_records': att_data,
        })
