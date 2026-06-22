import json
import os
from datetime import datetime
import requests
from fastapi import Request
from collections import defaultdict
import re

LOG_DIR = "logs"
LOG_FILE = os.path.join(LOG_DIR, "attacks.json")
os.makedirs(LOG_DIR, exist_ok=True)

# Simple in-memory brute force counter (IP → attempt count)
brute_force_counter = defaultdict(int)

# ==================== MOST COMMON ATTACK PATTERNS ====================
SQLI_PATTERNS = [
    r"(?i)(union\s+select|select\s+.*from|1\s*=\s*1|--|\bor\b|\bunion\b|drop\s+table|insert\s+into|update\s+.*set|delete\s+from)",
    r"['\"](?:\s*(?:--|#|\/\*|\bor\b|\band\b))",
]

XSS_PATTERNS = [
    r"(?i)(<script|javascript:|onerror=|onload=|alert\(|eval\(|<img|<svg|%3Cscript)",
]

PATH_TRAVERSAL_PATTERNS = [
    r"(?i)(\.\./|\.\.\\|%2e%2e%2f|%252e%252e|\/etc\/passwd|\/windows\/win.ini)",
]

COMMAND_INJECTION_PATTERNS = [
    r"(?i)(;\s*|&&|\|\||`|\$\(|cmd\.exe|powershell|bash -c|nc -e|wget |curl )",
]

SCANNER_PATHS = [
    "wp-admin", "wp-login", "phpmyadmin", "admin", "config", "backup", "shell", ".env",
    "owa", "exchange", "jenkins", "gitlab", "jira", "confluence", "api/v1", "actuator"
]

def detect_attack_type(request: Request, path: str, username: str = None, password: str = None) -> dict:
    """Smart detection - returns best attack type + tags"""
    text_to_check = f"{path} {request.url.query or ''} {username or ''} {password or ''} {request.headers.get('user-agent', '')}"
    text_lower = text_to_check.lower()

    tags = []
    attack_type = "scan"  # default

    # 1. SQL Injection
    if any(re.search(pat, text_to_check) for pat in SQLI_PATTERNS):
        attack_type = "sql_injection"
        tags.append("sqli")

    # 2. XSS
    elif any(re.search(pat, text_to_check) for pat in XSS_PATTERNS):
        attack_type = "xss_attempt"
        tags.append("xss")

    # 3. Path Traversal
    elif any(re.search(pat, text_to_check) for pat in PATH_TRAVERSAL_PATTERNS):
        attack_type = "path_traversal"
        tags.append("lfi")

    # 4. Command Injection
    elif any(re.search(pat, text_to_check) for pat in COMMAND_INJECTION_PATTERNS):
        attack_type = "command_injection"
        tags.append("rce")

    # 5. Brute Force / Credential Stuffing
    public_ip = get_public_ip(request)
    brute_force_counter[public_ip] += 1
    if brute_force_counter[public_ip] >= 5:  # 5+ attempts from same IP
        attack_type = "brute_force"
        tags.append("credential_stuffing")

    # 6. Common Scanner / Probing
    if any(scanner in text_lower for scanner in SCANNER_PATHS):
        attack_type = "vulnerability_scan"
        tags.append("automated_tool")

    # Fallback for normal login attempts
    if attack_type == "scan" and username and password:
        attack_type = "login_attempt"

    return {
        "type": attack_type,
        "tags": tags or ["generic_scan"],
        "confidence": "high" if tags else "medium"
    }


def get_public_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip
    return request.client.host


def get_geo_info(ip: str) -> dict:
    if not ip or ip.startswith(("127.", "192.", "10.", "172.")) or ip == "::1":
        return {"country": "Local / Private", "region": "Local", "city": "Local", "org": "N/A"}
    try:
        r = requests.get(f"https://ipapi.co/{ip}/json/", timeout=5)
        if r.status_code == 200:
            data = r.json()
            return {
                "country": data.get("country_name"),
                "region": data.get("region"),
                "city": data.get("city"),
                "org": data.get("org")
            }
    except:
        pass
    return {"country": "Unknown", "region": "Unknown", "city": "Unknown", "org": "Lookup failed"}


def log_attack(request: Request, base_data: dict):
    """Main logging - now uses smart detection"""
    detection = detect_attack_type(
        request,
        base_data.get("path", ""),
        base_data.get("username"),
        base_data.get("password")
    )

    # Merge everything
    log_entry = {
        **base_data,
        **detection,                    # type + tags + confidence
        "public_ip": get_public_ip(request),
        "geo": get_geo_info(get_public_ip(request)),
        "timestamp_utc": datetime.utcnow().isoformat(),
        "timestamp_local": datetime.now().isoformat(),
        "user_agent": request.headers.get("user-agent"),
        "method": request.method,
        "headers": dict(request.headers)
    }

    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(json.dumps(log_entry, ensure_ascii=False) + "\n")
    except Exception as e:
        print(f"Logging error: {e}")