"""
Quick test for user creation and authentication issue
Run: python manage.py runserver then curl the endpoints
"""

# After adding to urls.py, you can test with:
# 1. Create user: curl -X POST http://localhost:8000/api/test/create-user/ -H "Content-Type: application/json" -d '{"username":"test1","password":"pass123","email":"test@example.com"}'
# 2. Login: curl -X POST http://localhost:8000/api/token/ -H "Content-Type: application/json" -d '{"username":"test1","password":"pass123"}'

from rest_framework.decorators import api_view
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.models import User

@api_view(['POST'])
@permission_classes([AllowAny])
def test_create_user(request):
    """Test user creation endpoint - NO AUTH REQUIRED"""
    username = request.data.get('username')
    password = request.data.get('password')
    email = request.data.get('email', '')
    
    if not username or not password:
        return Response({'error': 'username and password required'}, status=400)
    
    try:
        # Create user
        user = User.objects.create_user(username=username, email=email, password=password)
        user.is_active = True
        user.save()
        
        # Verify password immediately
        if user.check_password(password):
            return Response({
                'success': True,
                'username': user.username,
                'password_verified': True,
                'is_active': user.is_active,
                'message': f'User {username} created successfully with verified password'
            }, status=201)
        else:
            return Response({
                'success': True,
                'username': user.username,
                'password_verified': False,
                'is_active': user.is_active,
                'message': f'User {username} created BUT password verification FAILED'
            }, status=500)
    except Exception as e:
        return Response({'error': str(e)}, status=500)
