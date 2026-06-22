# api/models.py
from django.db import models
from django.contrib.auth.models import User

class AttackLog(models.Model):
    ip_address = models.CharField(max_length=50)
    attack_type = models.CharField(max_length=100)
    timestamp = models.DateTimeField(auto_now_add=True)
    description = models.TextField(blank=True)
    is_blocked = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.ip_address} - {self.attack_type}"