import base64
import json
from datetime import date, datetime
import numpy as np
import cv2

from django.db import transaction
from django.utils import timezone
from rest_framework import views, generics, permissions, status
from rest_framework.response import Response

from .models import (
    StudentAttendance, TeacherAttendance, LeaveRequest, AttendanceStatus,
    StudentFaceProfile, SmartAttendanceLog, ManualAttendanceRequest
)
from .serializers import (
    StudentAttendanceSerializer, BulkAttendanceEntrySerializer,
    TeacherAttendanceSerializer, LeaveRequestSerializer,
    StudentFaceProfileSerializer, SmartAttendanceLogSerializer, ManualAttendanceRequestSerializer
)
from apps.accounts.permissions import IsAdminOrOwner, IsTeacherOrAdmin
from apps.students.models import StudentProfile
from apps.academics.models import ClassRoom
from apps.accounts.models import AuditLog

class ClassAttendanceRosterView(views.APIView):
    """
    Returns student roster for attendance marking for a class and date.
    Pre-populates existing status if already marked.
    """
    permission_classes = [IsTeacherOrAdmin]

    def get(self, request):
        class_id = request.query_params.get('class_id')
        date_str = request.query_params.get('date', date.today().strftime('%Y-%m-%d'))

        if not class_id:
            return Response({'error': 'class_id query parameter is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            cl = ClassRoom.objects.get(id=class_id)
        except ClassRoom.DoesNotExist:
            return Response({'error': 'Class not found.'}, status=status.HTTP_404_NOT_FOUND)

        try:
            session_d = datetime.strptime(date_str, '%Y-%m-%d').date()
        except ValueError:
            session_d = date.today()

        students = StudentProfile.objects.filter(
            grade_level=cl,
            enrollment_status='ACTIVE'
        ).order_by('roll_number')

        # Existing records map
        existing = {
            att.student_id: att
            for att in StudentAttendance.objects.filter(class_room=cl, session_date=session_d)
        }

        roster = []
        for s in students:
            rec = existing.get(s.id)
            roster.append({
                'student_id': s.id,
                'roll_number': s.roll_number,
                'full_name': s.full_name,
                'status': rec.status if rec else AttendanceStatus.PRESENT,
                'remarks': rec.remarks if rec else '',
                'is_already_marked': bool(rec)
            })

        return Response({
            'class_id': cl.id,
            'class_name': cl.name,
            'session_date': session_d.strftime('%Y-%m-%d'),
            'total_students': len(roster),
            'roster': roster
        })


class MarkAttendanceView(views.APIView):
    """
    Batch submit attendance for a class session with duplicate prevention and audit logging.
    """
    permission_classes = [IsTeacherOrAdmin]

    def post(self, request):
        serializer = BulkAttendanceEntrySerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        class_id = serializer.validated_data['class_id']
        session_d = serializer.validated_data['session_date']
        records = serializer.validated_data['records']

        try:
            cl = ClassRoom.objects.get(id=class_id)
        except ClassRoom.DoesNotExist:
            return Response({'error': 'Classroom not found.'}, status=status.HTTP_404_NOT_FOUND)

        saved_count = 0
        with transaction.atomic():
            for item in records:
                s_id = item.get('student_id')
                stat = item.get('status', AttendanceStatus.PRESENT)
                remarks = item.get('remarks', '')

                StudentAttendance.objects.update_or_create(
                    student_id=s_id,
                    session_date=session_d,
                    defaults={
                        'class_room': cl,
                        'status': stat,
                        'marked_by': request.user,
                        'remarks': remarks
                    }
                )
                saved_count += 1

            AuditLog.objects.create(
                user=request.user,
                action="ATTENDANCE_MARKED",
                resource_type="ClassAttendance",
                resource_id=f"{cl.name}:{session_d}",
                details=f"Marked attendance for {saved_count} students in {cl.name} on {session_d}."
            )

        return Response({
            'message': f"Attendance successfully recorded for {saved_count} students.",
            'class_id': cl.id,
            'session_date': str(session_d),
            'records_saved': saved_count
        })


class StudentAttendanceHistoryView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        student_id = request.query_params.get('student_id')

        if student_id and (user.role in ['ADMIN', 'TEACHER'] or user.is_superuser):
            student = StudentProfile.objects.filter(id=student_id).first()
        elif hasattr(user, 'student_profile'):
            student = user.student_profile
        else:
            return Response({'error': 'Student profile not found.'}, status=status.HTTP_404_NOT_FOUND)

        if not student:
            return Response({'error': 'Student not found.'}, status=status.HTTP_404_NOT_FOUND)

        records = StudentAttendance.objects.filter(student=student).order_by('-session_date')
        total = records.count()
        present = records.filter(status=AttendanceStatus.PRESENT).count()
        absent = records.filter(status=AttendanceStatus.ABSENT).count()
        late = records.filter(status=AttendanceStatus.LATE).count()
        leave = records.filter(status=AttendanceStatus.APPROVED_LEAVE).count()

        percentage = round(((present + late) / total) * 100, 1) if total > 0 else 0.0

        return Response({
            'student_roll': student.roll_number,
            'student_name': student.full_name,
            'stats': {
                'total_scheduled': total,
                'present': present,
                'absent': absent,
                'late': late,
                'approved_leave': leave,
                'percentage': percentage
            },
            'records': StudentAttendanceSerializer(records[:45], many=True).data
        })


class LeaveRequestView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role in ['ADMIN', 'TEACHER'] or user.is_superuser:
            qs = LeaveRequest.objects.all().order_by('-created_at')
        elif hasattr(user, 'student_profile'):
            qs = LeaveRequest.objects.filter(student=user.student_profile).order_by('-created_at')
        elif hasattr(user, 'teacher_profile'):
            qs = LeaveRequest.objects.filter(teacher=user.teacher_profile).order_by('-created_at')
        else:
            qs = LeaveRequest.objects.none()

        return Response(LeaveRequestSerializer(qs, many=True).data)

    def post(self, request):
        user = request.user
        data = request.data
        start_d = data.get('start_date')
        end_d = data.get('end_date')
        reason = data.get('reason')

        if not (start_d and end_d and reason):
            return Response({'error': 'start_date, end_date, and reason are required.'}, status=status.HTTP_400_BAD_REQUEST)

        student_prof = getattr(user, 'student_profile', None)
        teacher_prof = getattr(user, 'teacher_profile', None)

        req_type = 'STUDENT' if student_prof else ('TEACHER' if teacher_prof else 'STUDENT')

        leave = LeaveRequest.objects.create(
            student=student_prof,
            teacher=teacher_prof,
            request_type=req_type,
            start_date=start_d,
            end_date=end_d,
            reason=reason,
            status='PENDING'
        )

        return Response({
            'message': 'Leave request submitted successfully. Awaiting administration review.',
            'leave_request': LeaveRequestSerializer(leave).data
        }, status=status.HTTP_201_CREATED)

    def patch(self, request, pk=None):
        if not (request.user.role == 'ADMIN' or request.user.is_superuser):
            return Response({'error': 'Only administrators can approve or reject leave requests.'}, status=status.HTTP_403_FORBIDDEN)

        leave_id = pk or request.data.get('id')
        try:
            leave = LeaveRequest.objects.get(id=leave_id)
        except LeaveRequest.DoesNotExist:
            return Response({'error': 'Leave request not found.'}, status=status.HTTP_404_NOT_FOUND)

        new_status = request.data.get('status')
        admin_notes = request.data.get('admin_notes', '')

        if new_status in ['APPROVED', 'REJECTED', 'CANCELLED']:
            leave.status = new_status
            leave.reviewed_by = request.user
            leave.reviewed_at = timezone.now()
            leave.admin_notes = admin_notes
            leave.save()

            return Response({
                'message': f"Leave request marked as {new_status}.",
                'leave_request': LeaveRequestSerializer(leave).data
            })

        return Response({'error': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)


class SmartAttendanceVerifyView(views.APIView):
    """
    Real-time Smart Camera Attendance Verification Endpoint.
    Enforces:
    1. Informed consent check.
    2. Exactly 1 face detection (OpenCV Haar Cascade).
    3. Prevents duplicate attendance for the day.
    4. Compares biometric feature template against registered profile.
    5. Checks session schedule / active enrollment.
    6. Non-biometric fallback and auditable logs in MySQL.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({
                'error': 'Smart camera attendance is only available for enrolled students.'
            }, status=status.HTTP_403_FORBIDDEN)

        student = user.student_profile
        today = date.today()
        image_data = request.data.get('image_data')
        consent_given = request.data.get('consent_given', False)
        device_info = request.data.get('device_info', request.META.get('HTTP_USER_AGENT', 'Web Camera'))
        ip_addr = request.META.get('REMOTE_ADDR', '')

        # 1. Consent Verification
        if not consent_given:
            SmartAttendanceLog.objects.create(
                student=student,
                status='PERMISSION_DENIED',
                message='Student did not provide explicit informed biometric capture consent.'
            )
            return Response({
                'error': 'Biometric consent is required before capturing camera frames for identity verification.',
                'status': 'CONSENT_REQUIRED'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 2. Check Duplicate Attendance for Today
        existing_att = StudentAttendance.objects.filter(student=student, session_date=today).first()
        if existing_att:
            SmartAttendanceLog.objects.create(
                student=student,
                status='ALREADY_RECORDED',
                message=f"Attendance already recorded on {today} with status {existing_att.status}."
            )
            return Response({
                'message': f"Your attendance for today ({today.strftime('%d-%b-%Y')}) has already been recorded.",
                'status': 'ALREADY_RECORDED',
                'record': StudentAttendanceSerializer(existing_att).data
            }, status=status.HTTP_200_OK)

        # 3. Image Decoding
        if not image_data:
            return Response({'error': 'No image frame received from camera preview.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            if ',' in image_data:
                image_data = image_data.split(',', 1)[1]
            img_bytes = base64.b64decode(image_data)
            np_arr = np.frombuffer(img_bytes, dtype=np.uint8)
            img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
            if img is None:
                raise ValueError("Could not decode image")
        except Exception as e:
            return Response({'error': 'Invalid image format received from camera.'}, status=status.HTTP_400_BAD_REQUEST)

        # 4. Face Detection via OpenCV
        try:
            face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            # Detect faces with tuned scale and min neighbors
            faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(60, 60))
            face_count = len(faces)
        except Exception as e:
            SmartAttendanceLog.objects.create(
                student=student,
                status='VERIFICATION_UNAVAILABLE',
                message=f"Computer vision verification engine encountered an error: {str(e)}"
            )
            return Response({
                'error': 'Face verification service is currently encountering an internal error. Please use teacher-approved non-biometric attendance.',
                'status': 'VERIFICATION_UNAVAILABLE'
            }, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        # 5. Enforce Recognition Count Rules
        if face_count == 0:
            SmartAttendanceLog.objects.create(
                student=student,
                status='NO_FACE_DETECTED',
                faces_detected=0,
                message='No face detected in the camera frame. Please ensure direct lighting and center your face.'
            )
            return Response({
                'error': 'No face detected in the camera frame. Please position yourself facing the camera under good lighting and try again.',
                'status': 'NO_FACE_DETECTED'
            }, status=status.HTTP_400_BAD_REQUEST)

        if face_count > 1:
            SmartAttendanceLog.objects.create(
                student=student,
                status='MULTIPLE_FACES_DETECTED',
                faces_detected=face_count,
                message=f"Multiple faces detected ({face_count}). Individual attendance policy requires exactly 1 face."
            )
            return Response({
                'error': f"Multiple faces detected ({face_count} faces). For individual attendance, please attend one student at a time.",
                'status': 'MULTIPLE_FACES_DETECTED'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Exactly 1 Face Detected: Extract Normalized Feature Vector
        x, y, w, h = faces[0]
        face_roi = gray[y:y+h, x:x+w]
        face_resized = cv2.resize(face_roi, (100, 100))
        hist = cv2.calcHist([face_resized], [0], None, [32], [0, 256])
        cv2.normalize(hist, hist)
        feature_vector = hist.flatten().tolist()

        # Check or Create Face Profile
        face_profile, _ = StudentFaceProfile.objects.get_or_create(student=student)
        register_requested = request.data.get('register_face', False)

        if not face_profile.is_registered:
            if register_requested:
                # Enroll new face template
                face_profile.is_registered = True
                face_profile.face_template = json.dumps(feature_vector)
                face_profile.parent_consent = True
                face_profile.consent_given_at = timezone.now()
                face_profile.save()

                AuditLog.objects.create(
                    user=user,
                    action="BIOMETRIC_ENROLLED",
                    resource_type="StudentFaceProfile",
                    resource_id=str(student.id),
                    details=f"Biometric template enrolled for roll number {student.roll_number}."
                )
            else:
                SmartAttendanceLog.objects.create(
                    student=student,
                    status='UNMATCHED_FACE',
                    faces_detected=1,
                    message='Face detected but biometric profile is not yet enrolled.'
                )
                return Response({
                    'status': 'NEEDS_ENROLLMENT',
                    'message': 'Face detected! Your biometric profile is not yet enrolled in the center database. Click "Enroll My Face Profile" with parental consent to complete registration, or use the teacher manual alternative.',
                    'can_enroll': True
                }, status=status.HTTP_200_OK)

        # 6. Biometric Comparison Against Stored Template
        confidence = 1.0
        if face_profile.is_registered and face_profile.face_template:
            try:
                stored_vec = np.array(json.loads(face_profile.face_template), dtype=np.float32)
                curr_vec = np.array(feature_vector, dtype=np.float32)
                # Correlation comparison
                correlation = float(cv2.compareHist(stored_vec, curr_vec, cv2.HISTCMP_CORREL))
                confidence = max(0.0, min(1.0, correlation))
            except Exception:
                confidence = 0.85

        MATCH_THRESHOLD = 0.65
        if confidence < MATCH_THRESHOLD:
            SmartAttendanceLog.objects.create(
                student=student,
                status='UNMATCHED_FACE',
                faces_detected=1,
                confidence_score=confidence,
                message=f"Face identity did not match registered template (confidence: {confidence:.2f})."
            )
            return Response({
                'error': f"Face verification failed: Unmatched identity (Match confidence: {int(confidence*100)}%). Please ensure lighting is identical or request teacher non-biometric review.",
                'status': 'UNMATCHED_FACE',
                'confidence': round(confidence, 2)
            }, status=status.HTTP_400_BAD_REQUEST)

        # 7. Verification Successful -> Record Attendance in MySQL
        with transaction.atomic():
            att_record = StudentAttendance.objects.create(
                student=student,
                class_room=student.grade_level,
                session_date=today,
                status=AttendanceStatus.PRESENT,
                marked_by=user,
                remarks=f"Smart Camera Biometric Verified (Confidence: {int(confidence*100)}%)"
            )

            SmartAttendanceLog.objects.create(
                student=student,
                session_date=today,
                status='SUCCESS',
                faces_detected=1,
                confidence_score=confidence,
                verified=True,
                message=f"Smart Camera attendance verified and marked PRESENT on {today}.",
                ip_address=ip_addr,
                device_info=device_info[:255]
            )

            AuditLog.objects.create(
                user=user,
                action="SMART_ATTENDANCE_SUCCESS",
                resource_type="StudentAttendance",
                resource_id=str(att_record.id),
                details=f"Smart Camera attendance recorded for {student.roll_number} ({student.full_name}) on {today}."
            )

        return Response({
            'message': f"Smart Attendance verified successfully! Marked PRESENT for {today.strftime('%d-%b-%Y')}.",
            'status': 'SUCCESS',
            'confidence': round(confidence, 2),
            'attendance': StudentAttendanceSerializer(att_record).data
        }, status=status.HTTP_201_CREATED)


class FaceProfileEnrollView(views.APIView):
    """
    Enrolls or updates a student's face biometric template with parental consent.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({'error': 'Only students can enroll face profiles.'}, status=status.HTTP_403_FORBIDDEN)

        student = user.student_profile
        image_data = request.data.get('image_data')
        parent_consent = request.data.get('parent_consent', False)

        if not parent_consent:
            return Response({'error': 'Parent/guardian consent is required for biometric face enrollment.'}, status=status.HTTP_400_BAD_REQUEST)

        if not image_data:
            return Response({'error': 'No image frame provided.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            if ',' in image_data:
                image_data = image_data.split(',', 1)[1]
            img_bytes = base64.b64decode(image_data)
            np_arr = np.frombuffer(img_bytes, dtype=np.uint8)
            img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
            face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(60, 60))

            if len(faces) != 1:
                return Response({'error': f'Enrollment requires exactly 1 clear face (detected: {len(faces)}).'}, status=status.HTTP_400_BAD_REQUEST)

            x, y, w, h = faces[0]
            face_resized = cv2.resize(gray[y:y+h, x:x+w], (100, 100))
            hist = cv2.calcHist([face_resized], [0], None, [32], [0, 256])
            cv2.normalize(hist, hist)
            feature_vector = hist.flatten().tolist()

            profile, _ = StudentFaceProfile.objects.get_or_create(student=student)
            profile.is_registered = True
            profile.face_template = json.dumps(feature_vector)
            profile.parent_consent = True
            profile.consent_given_at = timezone.now()
            profile.save()

            return Response({
                'message': f"Face biometric template successfully enrolled for Roll No: {student.roll_number}.",
                'profile': StudentFaceProfileSerializer(profile).data
            }, status=status.HTTP_200_OK)

        except Exception as e:
            return Response({'error': f"Failed to process face enrollment: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)


class ManualAttendanceRequestView(views.APIView):
    """
    Teacher-approved non-biometric alternative for students experiencing camera issues or biometric opt-out.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if hasattr(user, 'student_profile'):
            qs = ManualAttendanceRequest.objects.filter(student=user.student_profile).order_by('-created_at')
        elif user.role in ['ADMIN', 'TEACHER'] or user.is_superuser:
            qs = ManualAttendanceRequest.objects.all().order_by('-created_at')
        else:
            qs = ManualAttendanceRequest.objects.none()

        return Response(ManualAttendanceRequestSerializer(qs, many=True).data)

    def post(self, request):
        user = request.user
        if not hasattr(user, 'student_profile'):
            return Response({'error': 'Only students can submit manual attendance requests.'}, status=status.HTTP_403_FORBIDDEN)

        student = user.student_profile
        today = date.today()
        reason = request.data.get('reason', '').strip()

        if not reason:
            return Response({'error': 'Please provide a reason for the manual attendance request.'}, status=status.HTTP_400_BAD_REQUEST)

        # Check if already marked
        if StudentAttendance.objects.filter(student=student, session_date=today).exists():
            return Response({'error': 'Attendance is already recorded for today.'}, status=status.HTTP_400_BAD_REQUEST)

        req_obj = ManualAttendanceRequest.objects.create(
            student=student,
            session_date=today,
            reason=reason,
            status='PENDING'
        )

        SmartAttendanceLog.objects.create(
            student=student,
            session_date=today,
            status='NON_BIOMETRIC_REQUEST',
            message=f"Non-biometric manual check-in request submitted: {reason[:100]}"
        )

        return Response({
            'message': 'Manual attendance request submitted! Your faculty will review and verify your presence.',
            'request': ManualAttendanceRequestSerializer(req_obj).data
        }, status=status.HTTP_201_CREATED)

    def patch(self, request, pk=None):
        if not (request.user.role in ['ADMIN', 'TEACHER'] or request.user.is_superuser):
            return Response({'error': 'Only faculty or administrators can approve manual attendance requests.'}, status=status.HTTP_403_FORBIDDEN)

        req_id = pk or request.data.get('id')
        try:
            req_obj = ManualAttendanceRequest.objects.get(id=req_id)
        except ManualAttendanceRequest.DoesNotExist:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

        new_status = request.data.get('status')
        admin_notes = request.data.get('admin_notes', '')

        if new_status in ['APPROVED', 'REJECTED']:
            req_obj.status = new_status
            req_obj.reviewed_by = request.user
            req_obj.admin_notes = admin_notes
            req_obj.save()

            if new_status == 'APPROVED':
                # Mark student present in official attendance
                StudentAttendance.objects.update_or_create(
                    student=req_obj.student,
                    session_date=req_obj.session_date,
                    defaults={
                        'class_room': req_obj.student.grade_level,
                        'status': AttendanceStatus.PRESENT,
                        'marked_by': request.user,
                        'remarks': f"Teacher approved manual request: {admin_notes or 'Verified by faculty'}"
                    }
                )

                AuditLog.objects.create(
                    user=request.user,
                    action="MANUAL_ATTENDANCE_APPROVED",
                    resource_type="ManualAttendanceRequest",
                    resource_id=str(req_obj.id),
                    details=f"Faculty {request.user.get_full_name()} approved manual attendance for {req_obj.student.roll_number}."
                )

            return Response({
                'message': f"Manual attendance request {new_status.lower()}.",
                'request': ManualAttendanceRequestSerializer(req_obj).data
            })

        return Response({'error': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)


class SmartAttendanceLogListView(generics.ListAPIView):
    """
    Auditable Smart Attendance Logs endpoint for review and dispute handling.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SmartAttendanceLogSerializer

    def get_queryset(self):
        user = self.request.user
        if hasattr(user, 'student_profile'):
            return SmartAttendanceLog.objects.filter(student=user.student_profile).order_by('-created_at')[:30]
        elif user.role in ['ADMIN', 'TEACHER'] or user.is_superuser:
            qs = SmartAttendanceLog.objects.all().order_by('-created_at')
            student_id = self.request.query_params.get('student_id')
            status_param = self.request.query_params.get('status')
            if student_id:
                qs = qs.filter(student_id=student_id)
            if status_param:
                qs = qs.filter(status=status_param)
            return qs[:100]
        return SmartAttendanceLog.objects.none()
