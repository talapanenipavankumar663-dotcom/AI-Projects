from rest_framework import generics, permissions, status, views
from rest_framework.response import Response
from .models import (
    ClassRoom, Subject, Course, Timetable,
    StudyMaterial, LiveClass, RecordedLesson
)
from .serializers import (
    ClassRoomSerializer, SubjectSerializer, CourseSerializer,
    TimetableSerializer, StudyMaterialSerializer,
    LiveClassSerializer, RecordedLessonSerializer
)
from apps.accounts.permissions import IsAdminOrOwner, IsTeacherOrAdmin

class ClassRoomListView(generics.ListCreateAPIView):
    queryset = ClassRoom.objects.filter(is_active=True).order_by('grade_number')
    serializer_class = ClassRoomSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminOrOwner()]


class SubjectListView(generics.ListCreateAPIView):
    serializer_class = SubjectSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminOrOwner()]

    def get_queryset(self):
        qs = Subject.objects.select_related('class_room').all()
        class_id = self.request.query_params.get('class_id')
        grade = self.request.query_params.get('grade')
        if class_id:
            qs = qs.filter(class_room_id=class_id)
        if grade:
            qs = qs.filter(class_room__grade_number=grade)
        return qs


class CourseListView(generics.ListCreateAPIView):
    serializer_class = CourseSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminOrOwner()]

    def get_queryset(self):
        qs = Course.objects.select_related('class_room', 'subject', 'teacher__user').all()
        grade = self.request.query_params.get('grade')
        status_param = self.request.query_params.get('status')
        subject_id = self.request.query_params.get('subject_id')

        if grade:
            qs = qs.filter(class_room__grade_number=grade)
        if status_param:
            qs = qs.filter(status=status_param)
        if subject_id:
            qs = qs.filter(subject_id=subject_id)

        return qs


class CourseDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Course.objects.all()
    serializer_class = CourseSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminOrOwner()]


class TimetableListView(generics.ListCreateAPIView):
    serializer_class = TimetableSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsTeacherOrAdmin()]

    def get_queryset(self):
        qs = Timetable.objects.select_related('class_room', 'subject', 'teacher__user').all()
        class_id = self.request.query_params.get('class_id')
        day = self.request.query_params.get('day')
        if class_id:
            qs = qs.filter(class_room_id=class_id)
        if day:
            qs = qs.filter(day_of_week=day.upper())
        return qs


class StudyMaterialListView(generics.ListCreateAPIView):
    serializer_class = StudyMaterialSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.IsAuthenticated()]
        return [IsTeacherOrAdmin()]

    def get_queryset(self):
        user = self.request.user
        qs = StudyMaterial.objects.select_related('class_room', 'subject', 'uploaded_by').filter(is_published=True)

        # If student, filter by student's class
        if hasattr(user, 'student_profile'):
            qs = qs.filter(class_room=user.student_profile.grade_level)

        class_id = self.request.query_params.get('class_id')
        if class_id:
            qs = qs.filter(class_room_id=class_id)

        return qs

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)


class LiveClassListView(generics.ListCreateAPIView):
    serializer_class = LiveClassSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.IsAuthenticated()]
        return [IsTeacherOrAdmin()]

    def get_queryset(self):
        user = self.request.user
        qs = LiveClass.objects.select_related('class_room', 'subject', 'teacher__user').all()

        if hasattr(user, 'student_profile'):
            qs = qs.filter(class_room=user.student_profile.grade_level)

        return qs


class ClassRoomDetailView(views.APIView):
    """
    Detailed syllabus, timetable, AI curriculum, practice & practical session
    and learning resources view for Classes 1 through 10.
    """
    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminOrOwner()]

    def get(self, request, pk):
        try:
            cl = ClassRoom.objects.get(pk=pk)
        except ClassRoom.DoesNotExist:
            return Response({'error': 'Classroom not found.'}, status=status.HTTP_404_NOT_FOUND)

        subjects = Subject.objects.filter(class_room=cl)
        timetables = Timetable.objects.filter(class_room=cl).select_related('subject', 'teacher__user')
        courses = Course.objects.filter(class_room=cl, is_published=True)
        study_materials = StudyMaterial.objects.filter(class_room=cl, is_published=True)
        recorded_lessons = RecordedLesson.objects.filter(class_room=cl, is_published=True)

        ai_program = None
        if cl.grade_number in [7, 8, 9, 10]:
            ai_program = {
                'title': f"Class {cl.grade_number} Junior AI & Future Tech Program",
                'grade': cl.grade_number,
                'overview': "Structured Artificial Intelligence foundation curriculum tailored for secondary students, combining conceptual learning with safe, ethical digital practice.",
                'modules': [
                    {
                        'title': 'Introduction to AI',
                        'description': 'Core concepts of intelligence, how computers learn from data, neural network intuition, and difference between traditional programming and machine learning.'
                    },
                    {
                        'title': 'AI in Everyday Life',
                        'description': 'Real-world applications: smart recommendation engines, voice assistants, navigation systems, automated translation, and medical diagnostics.'
                    },
                    {
                        'title': 'Safe and Responsible AI Use',
                        'description': 'Digital citizenship, privacy principles, recognizing AI hallucinations, preventing plagiarism, and understanding algorithmic fairness.'
                    },
                    {
                        'title': 'Beginner Coding & Problem-Solving Activities',
                        'description': 'Logical thinking exercises, flowchart mapping, algorithmic pattern detection, and introduction to Python syntax and simple loops.'
                    },
                    {
                        'title': 'Practical Projects & Demonstrations',
                        'description': 'Hands-on interactive experiments: building a rule-based quiz bot, computer vision object identification demo, and prompt engineering activities.'
                    },
                    {
                        'title': 'Guest Sessions by Software Engineers',
                        'description': 'Interactive Q&A and real-world tech exposure with practicing IT professionals and software engineers.',
                        'status': 'Planned (Scheduling in progress for semester weekend tech talks)'
                    }
                ]
            }

        return Response({
            'class': ClassRoomSerializer(cl).data,
            'subjects': SubjectSerializer(subjects, many=True).data,
            'timetables': TimetableSerializer(timetables, many=True).data,
            'courses': CourseSerializer(courses, many=True).data,
            'study_materials': StudyMaterialSerializer(study_materials, many=True).data,
            'recorded_lessons': RecordedLessonSerializer(recorded_lessons, many=True).data,
            'ai_program': ai_program,
            'schedule_summary': {
                'days': 'Monday to Saturday (Class sessions) • Sunday practicals & special review',
                'evening_batch': '5:00 PM – 9:30 PM (Daily standard tuition)',
                'morning_batch': 'Admin-configurable batch for early review and board exam preparation',
                'practice_sessions': 'Daily 45-minute concept problem solving and doubt-clearing drills',
                'practical_sessions': 'Weekend hands-on science experiments, chess strategy, mental math speed tests, and logic puzzles',
            }
        })

    def patch(self, request, pk):
        try:
            cl = ClassRoom.objects.get(pk=pk)
        except ClassRoom.DoesNotExist:
            return Response({'error': 'Classroom not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = ClassRoomSerializer(cl, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        try:
            cl = ClassRoom.objects.get(pk=pk)
        except ClassRoom.DoesNotExist:
            return Response({'error': 'Classroom not found.'}, status=status.HTTP_404_NOT_FOUND)
        cl.is_active = False
        cl.save()
        return Response({'message': 'Classroom archived successfully.'})


class RecordedLessonListView(generics.ListCreateAPIView):
    serializer_class = RecordedLessonSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsTeacherOrAdmin()]

    def get_queryset(self):
        user = self.request.user
        qs = RecordedLesson.objects.select_related('class_room', 'subject', 'teacher__user').filter(is_published=True).order_by('-upload_date', '-id')

        class_id = self.request.query_params.get('class_id')
        grade = self.request.query_params.get('grade')
        subject_id = self.request.query_params.get('subject_id')

        if class_id:
            qs = qs.filter(class_room_id=class_id)
        if grade:
            qs = qs.filter(class_room__grade_number=grade)
        if subject_id:
            qs = qs.filter(subject_id=subject_id)

        # Enforce student access isolation
        if user and user.is_authenticated and hasattr(user, 'role') and user.role == 'STUDENT' and hasattr(user, 'student_profile'):
            qs = qs.filter(class_room=user.student_profile.grade_level)

        return qs

    def perform_create(self, serializer):
        teacher_prof = getattr(self.request.user, 'teacher_profile', None)
        serializer.save(teacher=teacher_prof)


class RecordedLessonDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = RecordedLesson.objects.all()
    serializer_class = RecordedLessonSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsTeacherOrAdmin()]
