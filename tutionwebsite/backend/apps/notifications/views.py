from django.db.models import Q
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import generics, views, permissions, status
from rest_framework.response import Response

from .models import (
    Notification, NotificationRead, Holiday, ContactEnquiry,
    EmailDeliveryLog, NotificationCategory, TargetAudience
)
from .serializers import (
    NotificationSerializer, HolidaySerializer, ContactEnquirySerializer,
    EmailDeliveryLogSerializer
)
from apps.accounts.permissions import IsAdminOrOwner, IsTeacherOrAdmin

class NotificationListView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        role = user.role # ADMIN, TEACHER, STUDENT, PARENT

        # Fetch notifications for ALL or specific role
        qs = Notification.objects.filter(
            Q(target_role=TargetAudience.ALL) | Q(target_role=role)
        ).order_by('-created_at')

        read_ids = set(NotificationRead.objects.filter(
            user=user
        ).values_list('notification_id', flat=True))

        serialized = []
        unread_count = 0
        for notif in qs[:30]:
            is_read = notif.id in read_ids
            if not is_read:
                unread_count += 1
            data = NotificationSerializer(notif, context={'request': request}).data
            data['is_read'] = is_read
            serialized.append(data)

        return Response({
            'unread_count': unread_count,
            'notifications': serialized
        })


class MarkNotificationReadView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            notif = Notification.objects.get(pk=pk)
        except Notification.DoesNotExist:
            return Response({'error': 'Notification not found.'}, status=status.HTTP_404_NOT_FOUND)

        NotificationRead.objects.get_or_create(notification=notif, user=request.user)
        return Response({'message': 'Notification marked as read.'})


class MarkAllNotificationsReadView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        role = user.role
        notifications = Notification.objects.filter(
            Q(target_role=TargetAudience.ALL) | Q(target_role=role)
        )
        for n in notifications:
            NotificationRead.objects.get_or_create(notification=n, user=user)
        return Response({'message': 'All notifications marked as read.'})


class HolidayListCreateView(generics.ListCreateAPIView):
    serializer_class = HolidaySerializer
    queryset = Holiday.objects.all().order_by('-start_date')

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsTeacherOrAdmin()]

    def perform_create(self, serializer):
        holiday = serializer.save()
        # Automatically publish as in-app notification so students & parents see it on the bell
        Notification.objects.create(
            title=f"Holiday Notice: {holiday.title}",
            message=f"{holiday.reason}. Center closed from {holiday.start_date.strftime('%d-%b-%Y')} to {holiday.end_date.strftime('%d-%b-%Y')}. {holiday.description or ''}",
            category=NotificationCategory.HOLIDAY,
            target_role=holiday.audience,
            created_by=self.request.user
        )


class ContactEnquiryCreateView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ContactEnquirySerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        enquiry = serializer.save()

        # Email notification to Admin
        subject = f"New Contact Enquiry: {enquiry.subject} from {enquiry.full_name}"
        msg = f"""New Enquiry Received at Sri Pragna Tuition Center:
Name: {enquiry.full_name}
Email: {enquiry.email}
Phone: {enquiry.phone or 'Not provided'}
Subject: {enquiry.subject}
Message:
{enquiry.message}
"""
        try:
            send_mail(
                subject=subject,
                message=msg,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[settings.ADMIN_NOTIFICATION_EMAIL],
                fail_silently=True
            )
        except Exception:
            pass

        return Response({
            'message': 'Thank you! Your message has been sent to our administrative office. We will get back to you shortly.',
            'enquiry': ContactEnquirySerializer(enquiry).data
        }, status=status.HTTP_201_CREATED)


class ContactEnquiryAdminListView(generics.ListAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = ContactEnquirySerializer
    queryset = ContactEnquiry.objects.all().order_by('-created_at')


class EmailDeliveryLogListView(generics.ListAPIView):
    permission_classes = [IsAdminOrOwner]
    serializer_class = EmailDeliveryLogSerializer
    queryset = EmailDeliveryLog.objects.all().order_by('-created_at')
