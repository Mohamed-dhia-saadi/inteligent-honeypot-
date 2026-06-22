from django.urls import path
from . import views

urlpatterns = [
    # Auth (no JWT required)
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    path('me/', views.me_view, name='me'),

    # Dashboard (all authenticated users)
    path('dashboard/', views.dashboard_stats_view, name='dashboard'),

    # Admin only
    path('admin/honeypot-logs/', views.honeypot_logs_view, name='honeypot-logs'),
    path('admin/blocked-ips/', views.blocked_ips_view, name='blocked-ips'),
    path('admin/users/', views.users_list_view, name='users-list'),
    path('admin/groups/', views.groups_list_view, name='groups-list'),
    path('admin/login-events/', views.login_events_view, name='login-events'),
    path('admin/crud-events/', views.crud_events_view, name='crud-events'),
]