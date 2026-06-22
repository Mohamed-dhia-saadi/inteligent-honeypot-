# line_analyser/urls.py
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenRefreshView, TokenVerifyView
from server.views import (
    CustomTokenObtainPairView,
    logout_view,
    me_view,
    dashboard_stats,
    get_logs, add_log, update_log, delete_log,
    get_blocked_ips, create_blocked_ip, update_blocked_ip, delete_blocked_ip,
    get_users, create_user, update_user, delete_user,
)

urlpatterns = [
    # Django admin
    path('admin/', admin.site.urls),

    # ── Auth JWT ──────────────────────────────────────────────
    path('api/auth/login/',   CustomTokenObtainPairView.as_view(), name='login'),
    path('api/auth/refresh/', TokenRefreshView.as_view(),          name='refresh'),
    path('api/auth/verify/',  TokenVerifyView.as_view(),           name='verify'),
    path('api/auth/logout/',  logout_view,                         name='logout'),
    path('api/auth/me/',      me_view,                             name='me'),

    # ── Dashboard ─────────────────────────────────────────────
    path('api/dashboard/',    dashboard_stats,                     name='dashboard'),

    # ── Honeypot logs ─────────────────────────────────────────
    path('api/admin/honeypot-logs/',         get_logs,    name='honeypot-logs'),
    path('api/admin/honeypot-logs/add/',     add_log,     name='add-log'),
    path('api/admin/honeypot-logs/<int:pk>/', update_log,  name='update-log'),
    path('api/admin/honeypot-logs/<int:pk>/delete/', delete_log, name='delete-log'),

    # ── Blocked IPs ───────────────────────────────────────────
    path('api/admin/blocked-ips/',              get_blocked_ips,   name='blocked-ips'),
    path('api/admin/blocked-ips/add/',          create_blocked_ip, name='create-blocked-ip'),
    path('api/admin/blocked-ips/<str:ip>/',     update_blocked_ip, name='update-blocked-ip'),
    path('api/admin/blocked-ips/<str:ip>/delete/', delete_blocked_ip, name='delete-blocked-ip'),

    # ── Users ─────────────────────────────────────────────────
    path('api/admin/users/',              get_users,    name='users'),
    path('api/admin/users/add/',          create_user,  name='create-user'),
    path('api/admin/users/<int:pk>/',     update_user,  name='update-user'),
    path('api/admin/users/<int:pk>/delete/', delete_user, name='delete-user'),

    # ── FastAPI honeypot (inchangé) ───────────────────────────
    path('api/', include('api.urls')),
]