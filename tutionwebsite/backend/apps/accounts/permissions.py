from rest_framework import permissions
from .models import UserRole

class IsAdminOrOwner(permissions.BasePermission):
    """Allows access only to admin or center owner users."""

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role == UserRole.ADMIN or request.user.is_superuser)
        )

class IsTeacherOrAdmin(permissions.BasePermission):
    """Allows access to teachers and admins."""

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role in [UserRole.TEACHER, UserRole.ADMIN] or request.user.is_superuser)
        )

class IsStudentOrAdmin(permissions.BasePermission):
    """Allows access to students and admins."""

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role in [UserRole.STUDENT, UserRole.ADMIN] or request.user.is_superuser)
        )

class IsSelfStudentOrAdmin(permissions.BasePermission):
    """Allows student to access their own object or admin."""

    def has_object_permission(self, request, view, obj):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.user.role == UserRole.ADMIN or request.user.is_superuser:
            return True
        # Check student profile linkage
        if hasattr(obj, 'student') and hasattr(obj.student, 'user'):
            return obj.student.user == request.user
        if hasattr(obj, 'user'):
            return obj.user == request.user
        return False
