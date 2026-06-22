from django.contrib.auth import authenticate
from django.contrib.auth.models import User, Group
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.authentication import JWTAuthentication

# Import your models - adjust to your actual app names
try:
    from .models import HoneypotLog, BlockedIP
except ImportError:
    HoneypotLog = None
    BlockedIP = None

try:
    from easyaudit.models import LoginEvent, CRUDEvent
except ImportError:
    LoginEvent = None
    CRUDEvent = None


# ─── Auth ───────────────────────────────────────────────────────────────────

@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
def login_view(request):
    """
    POST /api/login/
    Body: { "username": "...", "password": "..." }
    Returns: { "access": "...", "refresh": "...", "user": { ... } }
    """
    username = request.data.get('username')
    password = request.data.get('password')

    if not username or not password:
        return Response(
            {'error': 'Username and password are required'},
            status=status.HTTP_400_BAD_REQUEST
        )

    user = authenticate(request, username=username, password=password)

    if user is None:
        return Response(
            {'error': 'Invalid credentials'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    if not user.is_active:
        return Response(
            {'error': 'Account is disabled'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    refresh = RefreshToken.for_user(user)

    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'is_staff': user.is_staff,
            'is_superuser': user.is_superuser,
            'role': 'admin' if user.is_staff else 'user',
        }
    })


@api_view(['POST'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """
    POST /api/logout/
    Blacklists the refresh token (requires simplejwt blacklist app).
    """
    try:
        refresh_token = request.data.get('refresh')
        if refresh_token:
            token = RefreshToken(refresh_token)
            token.blacklist()
        return Response({'message': 'Logged out successfully'})
    except Exception:
        # Even if blacklist fails, return success (client deletes token anyway)
        return Response({'message': 'Logged out'})


@api_view(['GET'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated])
def me_view(request):
    """GET /api/me/ — Returns current user info"""
    user = request.user
    return Response({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'is_staff': user.is_staff,
        'is_superuser': user.is_superuser,
        'role': 'admin' if user.is_staff else 'user',
    })


# ─── Admin endpoints ─────────────────────────────────────────────────────────

@api_view(['GET'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated, IsAdminUser])
def honeypot_logs_view(request):
    """GET /api/admin/honeypot-logs/"""
    if HoneypotLog is None:
        return Response({'error': 'HoneypotLog model not available'}, status=404)

    logs = HoneypotLog.objects.all().order_by('-timestamp')[:200]
    data = list(logs.values(
        'id', 'ip_address', 'username', 'timestamp', 'user_agent', 'path'
    ))
    return Response({'results': data, 'count': len(data)})


@api_view(['GET'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated, IsAdminUser])
def blocked_ips_view(request):
    """GET /api/admin/blocked-ips/"""
    if BlockedIP is None:
        return Response({'error': 'BlockedIP model not available'}, status=404)

    ips = BlockedIP.objects.all().order_by('-created_at')
    data = list(ips.values('id', 'ip_address', 'reason', 'created_at', 'is_active'))
    return Response({'results': data, 'count': len(data)})


@api_view(['GET'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated, IsAdminUser])
def users_list_view(request):
    """GET /api/admin/users/"""
    users = User.objects.all().order_by('-date_joined')
    data = list(users.values(
        'id', 'username', 'email', 'is_staff', 'is_active',
        'is_superuser', 'date_joined', 'last_login'
    ))
    return Response({'results': data, 'count': len(data)})


@api_view(['GET'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated, IsAdminUser])
def groups_list_view(request):
    """GET /api/admin/groups/"""
    groups = Group.objects.prefetch_related('permissions').all()
    data = [
        {
            'id': g.id,
            'name': g.name,
            'permissions_count': g.permissions.count(),
        }
        for g in groups
    ]
    return Response({'results': data, 'count': len(data)})


@api_view(['GET'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated, IsAdminUser])
def login_events_view(request):
    """GET /api/admin/login-events/"""
    if LoginEvent is None:
        return Response({'error': 'easyaudit LoginEvent not available'}, status=404)

    events = LoginEvent.objects.select_related('user').order_by('-datetime')[:200]
    data = [
        {
            'id': e.id,
            'login_type': getattr(e, 'login_type', None) or getattr(e, 'event_type', None) or 'login',
            'username': e.user.username if getattr(e, 'user', None) else getattr(e, 'username', 'unknown'),
            'datetime': getattr(e, 'datetime', None) or getattr(e, 'timestamp', None),
            'remote_ip': getattr(e, 'remote_ip', None) or getattr(e, 'ip_address', None),
            'object_repr': getattr(e, 'object_repr', None),
        }
        for e in events
    ]
    return Response(data)


@api_view(['GET'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated, IsAdminUser])
def crud_events_view(request):
    """GET /api/admin/crud-events/"""
    if CRUDEvent is None:
        return Response({'error': 'easyaudit CRUDEvent not available'}, status=404)

    events = CRUDEvent.objects.select_related('user').order_by('-datetime')[:200]
    data = []
    for e in events:
        record = {'id': getattr(e, 'id', None)}
        for field in e._meta.concrete_fields:
            name = field.name
            if name in record:
                continue
            value = getattr(e, name, None)
            if hasattr(value, 'username'):
                value = value.username
            record[name] = value
        data.append(record)
    return Response(data)


# ─── User endpoints ───────────────────────────────────────────────────────────

@api_view(['GET'])
@authentication_classes([JWTAuthentication])
@permission_classes([IsAuthenticated])
def dashboard_stats_view(request):
    """GET /api/dashboard/ — accessible to all authenticated users"""
    user = request.user

    stats = {
        'username': user.username,
        'role': 'admin' if user.is_staff else 'user',
        'last_login': user.last_login,
    }

    # Admins get extra stats
    if user.is_staff:
        stats.update({
            'total_users': User.objects.count(),
            'active_users': User.objects.filter(is_active=True).count(),
            'honeypot_count': HoneypotLog.objects.count() if HoneypotLog else 0,
            'blocked_ips_count': BlockedIP.objects.filter(is_active=True).count() if BlockedIP else 0,
        })

    return Response(stats)