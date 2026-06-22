from django.urls import path
from . import views

urlpatterns = [
    path('logs/', views.get_logs, name='honeypot-logs'),
    path('logs/add/', views.add_log, name='add-honeypot-log'),   # ← new
]