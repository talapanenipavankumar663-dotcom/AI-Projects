from django.urls import path
from .views import (
    ClassRoomListView, ClassRoomDetailView, SubjectListView,
    CourseListView, CourseDetailView, TimetableListView,
    StudyMaterialListView, LiveClassListView,
    RecordedLessonListView, RecordedLessonDetailView
)

urlpatterns = [
    path('classes/', ClassRoomListView.as_view(), name='academic-classes'),
    path('classes/<int:pk>/', ClassRoomDetailView.as_view(), name='academic-class-detail'),
    path('subjects/', SubjectListView.as_view(), name='academic-subjects'),
    path('courses/', CourseListView.as_view(), name='academic-courses'),
    path('courses/<int:pk>/', CourseDetailView.as_view(), name='academic-course-detail'),
    path('timetables/', TimetableListView.as_view(), name='academic-timetables'),
    path('study-materials/', StudyMaterialListView.as_view(), name='academic-materials'),
    path('live-classes/', LiveClassListView.as_view(), name='academic-live-classes'),
    path('recorded-lessons/', RecordedLessonListView.as_view(), name='academic-recorded-lessons'),
    path('recorded-lessons/<int:pk>/', RecordedLessonDetailView.as_view(), name='academic-recorded-lesson-detail'),
]
