from rest_framework import serializers
from .models import (
    Notification, NotificationRead, Holiday, ContactEnquiry, EmailDeliveryLog
)

class NotificationSerializer(serializers.ModelSerializer):
    is_read = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = ['id', 'title', 'message', 'category', 'target_role', 'link_url', 'is_read', 'created_at']

    def get_is_read(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return NotificationRead.objects.filter(notification=obj, user=request.user).exists()


class HolidaySerializer(serializers.ModelSerializer):
    date_range_display = serializers.SerializerMethodField()

    class Meta:
        model = Holiday
        fields = '__all__'

    def get_date_range_display(self, obj):
        if obj.start_date == obj.end_date:
            return obj.start_date.strftime('%d-%b-%Y')
        return f"{obj.start_date.strftime('%d-%b-%Y')} to {obj.end_date.strftime('%d-%b-%Y')}"


class ContactEnquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactEnquiry
        fields = '__all__'
        read_only_fields = ['id', 'is_resolved', 'admin_reply', 'created_at']


class EmailDeliveryLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmailDeliveryLog
        fields = '__all__'
