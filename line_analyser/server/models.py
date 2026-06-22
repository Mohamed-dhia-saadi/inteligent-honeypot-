from django.db import models
import ipaddress
from django.utils import timezone


class HoneypotLog(models.Model):
    """Main table for all attacks coming from the FastAPI honeypot"""

    timestamp = models.DateTimeField(
        default=timezone.now,
        db_index=True,
        help_text="UTC timestamp from honeypot"
    )

    attack_type = models.CharField(
        max_length=80, 
        db_index=True,
        help_text="Detected attack type"
    )

    tags = models.JSONField(
        default=list,
        blank=True,
        null=True,
        help_text="List of tags"
    )

    ip_address = models.GenericIPAddressField(db_index=True)

    country = models.CharField(max_length=100, blank=True, default="")
    region = models.CharField(max_length=100, blank=True, default="")
    city = models.CharField(max_length=100, blank=True, default="")
    org = models.CharField(max_length=200, blank=True, default="")

    username = models.CharField(max_length=255, blank=True, default="", db_index=True)
    password = models.CharField(max_length=512, blank=True, default="")

    user_agent = models.TextField(blank=True, default="")
    http_method = models.CharField(max_length=10, blank=True, default="")
    path = models.CharField(max_length=512, blank=True, default="", db_index=True)
    query_string = models.TextField(blank=True, default="")
    referer = models.TextField(blank=True, default="")

    raw_headers = models.JSONField(default=dict, blank=True, null=True)
    extra_data = models.JSONField(default=dict, blank=True, null=True)

    confidence = models.CharField(
        max_length=20, 
        blank=True,
        null=True,
        default="medium",
        help_text="Detection confidence: high / medium / low"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    source = models.CharField(max_length=80, default="fastapi-honeypot", blank=True)

    class Meta:
        verbose_name = "Honeypot Attack Log"
        verbose_name_plural = "Honeypot Attack Logs"
        ordering = ["-timestamp"]
        indexes = [
            models.Index(fields=['attack_type', 'timestamp']),
            models.Index(fields=['ip_address', 'attack_type']),
            models.Index(fields=['attack_type', 'ip_address']),
            models.Index(fields=['tags']),
        ]

    def __str__(self):
        return f"{self.attack_type} from {self.ip_address} at {self.timestamp}"

    @property
    def is_private_ip(self):
        try:
            return ipaddress.ip_address(self.ip_address).is_private
        except ValueError:
            return False

    @property
    def is_credential_attempt(self):
        return bool(self.username or self.password)


class BlockedIP(models.Model):
    """Manage blocked IP addresses - IP comme clé primaire"""

    ip_address = models.GenericIPAddressField(
        primary_key=True,
        help_text="IP address that is blocked (Primary Key)"
    )

    timestamp = models.DateTimeField(
        default=timezone.now,
        verbose_name="Timestamp",
        help_text="When this IP was recorded/blocked"
    )

    is_blocked = models.BooleanField(
        default=False,
        verbose_name="Is Blocked",
        help_text="Whether this IP is blocked or not"
    )
    
    blocked_by = models.CharField(
        max_length=100, 
        blank=True, 
        null=True, 
        default="",
        verbose_name="Blocked By"
    )
    
    reason = models.CharField(
        max_length=255, 
        blank=True, 
        default="", 
        verbose_name="Reason"
    )
    
    notes = models.TextField(
        blank=True, 
        default="", 
        verbose_name="Notes"
    )

    class Meta:
        verbose_name = "Blocked IP"
        verbose_name_plural = "Blocked IPs"
        ordering = ['-timestamp']  # Tri par timestamp
        indexes = [
            models.Index(fields=['ip_address']),
            models.Index(fields=['is_blocked']),
            models.Index(fields=['-timestamp']),
        ]

    def __str__(self):
        status = "✓ Blocked" if self.is_blocked else "✗ Unblocked"
        return f"{self.ip_address} — {status} ({self.timestamp.strftime('%Y-%m-%d %H:%M')})"