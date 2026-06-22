# server/views.py
from django.db.models import Count
from django.utils import timezone
from django.contrib.auth.models import User

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.response import Response
from rest_framework import status

from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import HoneypotLog, BlockedIP
from .serializers import HoneypotLogSerializer, BlockedIPSerializer, UserSerializer


# ══════════════════════════════════════════════════════════════
#  CUSTOM JWT LOGIN — injecte is_staff + is_superuser
# ══════════════════════════════════════════════════════════════
class CustomTokenSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username']     = user.username
        token['is_staff']     = user.is_staff
        token['is_superuser'] = user.is_superuser
        token['email']        = user.email
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user
        data['user'] = {
            'id':           user.id,
            'username':     user.username,
            'email':        user.email,
            'is_staff':     user.is_staff,
            'is_superuser': user.is_superuser,
        }
        return data


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenSerializer


# ── Logout ────────────────────────────────────────────────────
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    try:
        token = RefreshToken(request.data['refresh'])
        token.blacklist()
        return Response({'detail': 'Déconnecté.'})
    except Exception:
        return Response({'detail': 'Token invalide.'}, status=400)


# ── Me — profil utilisateur connecté ─────────────────────────
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me_view(request):
    return Response(UserSerializer(request.user).data)


# ══════════════════════════════════════════════════════════════
#  DASHBOARD STATS
# ══════════════════════════════════════════════════════════════
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    today = timezone.now().date()

    attack_types = (
        HoneypotLog.objects
        .values('attack_type')
        .annotate(count=Count('id'))
        .order_by('-count')
    )
    top_ips = (
        HoneypotLog.objects
        .values('ip_address')
        .annotate(count=Count('id'))
        .order_by('-count')[:10]
    )
    recent = HoneypotLog.objects.order_by('-timestamp')[:10]

    return Response({
        'total_attacks':   HoneypotLog.objects.count(),
        'blocked_ips':     BlockedIP.objects.filter(is_blocked=True).count(),
        'attacks_today':   HoneypotLog.objects.filter(timestamp__date=today).count(),
        'attack_types':    {r['attack_type']: r['count'] for r in attack_types},
        'top_source_ips':  list(top_ips),
        'recent_sessions': HoneypotLogSerializer(recent, many=True).data,
    })


# ══════════════════════════════════════════════════════════════
#  HONEYPOT LOGS
# ══════════════════════════════════════════════════════════════
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_logs(request):
    logs = HoneypotLog.objects.all().order_by('-timestamp')
    # Filtres optionnels ?attack_type=ssh&ip=x.x.x.x
    attack_type = request.query_params.get('attack_type')
    ip          = request.query_params.get('ip')
    if attack_type:
        logs = logs.filter(attack_type__icontains=attack_type)
    if ip:
        logs = logs.filter(ip_address__icontains=ip)
    return Response(HoneypotLogSerializer(logs, many=True).data)


@api_view(['POST'])
@permission_classes([AllowAny])   # honeypot FastAPI peut poster sans login
def add_log(request):
    serializer = HoneypotLogSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PATCH', 'PUT'])
@permission_classes([IsAdminUser])
def update_log(request, pk):
    try:
        log = HoneypotLog.objects.get(pk=pk)
        serializer = HoneypotLogSerializer(log, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    except HoneypotLog.DoesNotExist:
        return Response({'detail': 'Not found.'}, status=404)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def delete_log(request, pk):
    try:
        log = HoneypotLog.objects.get(pk=pk)
        log.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    except HoneypotLog.DoesNotExist:
        return Response({'detail': 'Not found.'}, status=404)


# ══════════════════════════════════════════════════════════════
#  BLOCKED IPs
# ══════════════════════════════════════════════════════════════
@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_blocked_ips(request):
    ips = BlockedIP.objects.all().order_by('-timestamp')
    is_blocked = request.query_params.get('is_blocked')
    if is_blocked is not None:
        ips = ips.filter(is_blocked=is_blocked.lower() == 'true')
    return Response(BlockedIPSerializer(ips, many=True).data)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def create_blocked_ip(request):
    serializer = BlockedIPSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=400)


@api_view(['PATCH', 'PUT'])
@permission_classes([IsAdminUser])
def update_blocked_ip(request, ip):
    try:
        obj = BlockedIP.objects.get(ip_address=ip)
        serializer = BlockedIPSerializer(obj, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=400)
    except BlockedIP.DoesNotExist:
        return Response({'detail': 'Not found.'}, status=404)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def delete_blocked_ip(request, ip):
    try:
        BlockedIP.objects.get(ip_address=ip).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    except BlockedIP.DoesNotExist:
        return Response({'detail': 'Not found.'}, status=404)


# ══════════════════════════════════════════════════════════════
#  USERS (admin only)
# ══════════════════════════════════════════════════════════════
@api_view(['GET'])
@permission_classes([IsAdminUser])
def get_users(request):
    users = User.objects.all().order_by('-date_joined')
    return Response(UserSerializer(users, many=True).data)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def create_user(request):
    username = request.data.get('username', '').strip()
    email = request.data.get('email', '').strip()
    password = request.data.get('password', '')
    is_staff = bool(request.data.get('is_staff', False))
    is_superuser = bool(request.data.get('is_superuser', False))
    is_active = bool(request.data.get('is_active', True))

    if not username:
        return Response({'detail': 'Username is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if not password:
        return Response({'detail': 'Password is required.'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(username=username).exists():
        return Response({'detail': 'Username already exists.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        # Create user WITHOUT password first
        user = User(
            username=username,
            email=email,
            is_staff=is_staff,
            is_superuser=is_superuser,
            is_active=is_active
        )
        # Use set_password to properly hash it
        user.set_password(password)
        user.save()
        
        # Verify password immediately
        if not user.check_password(password):
            # Delete the invalid user
            user.delete()
            return Response(
                {'detail': 'Password verification failed. User not created.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response(
            {'detail': f'Error creating user: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['PATCH', 'PUT'])
@permission_classes([IsAdminUser])
def update_user(request, pk):
    try:
        user = User.objects.get(pk=pk)
        if 'username' in request.data:
            user.username = request.data.get('username', user.username)
        if 'email' in request.data:
            user.email = request.data.get('email', user.email)
        if 'is_staff' in request.data:
            user.is_staff = bool(request.data.get('is_staff'))
        if 'is_superuser' in request.data:
            user.is_superuser = bool(request.data.get('is_superuser'))
        if 'is_active' in request.data:
            user.is_active = bool(request.data.get('is_active'))
        if request.data.get('password'):
            user.set_password(request.data.get('password'))
        user.save()
        return Response(UserSerializer(user).data)
    except User.DoesNotExist:
        return Response({'detail': 'Not found.'}, status=404)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def delete_user(request, pk):
    try:
        User.objects.get(pk=pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    except User.DoesNotExist:
        return Response({'detail': 'Not found.'}, status=404)