# server/serializers.py
from rest_framework import serializers
from django.contrib.auth.models import User
from .models import HoneypotLog, BlockedIP


class HoneypotLogSerializer(serializers.ModelSerializer):
    class Meta:
        model  = HoneypotLog
        fields = '__all__'


class BlockedIPSerializer(serializers.ModelSerializer):
    class Meta:
        model  = BlockedIP
        fields = '__all__'


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ['id', 'username', 'email', 'is_staff',
                  'is_superuser', 'date_joined', 'last_login']