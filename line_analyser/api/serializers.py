# api/serializers.py
from rest_framework import serializers
from django.contrib.auth.models import User
from .models import AttackLog

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'is_staff']

class AttackLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AttackLog
        fields = '__all__'