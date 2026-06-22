from django.contrib import admin
from .models import HoneypotLog, BlockedIP   # ← Important : importer les deux modèles
from django.core.paginator import Paginator


# Paginator personnalisé pour désactiver la pagination
class NoPaginationPaginator(Paginator):
    """Paginator qui affiche tous les éléments sur une seule page"""
    def __init__(self, object_list, per_page, *args, **kwargs):
        # Mettre un nombre très élevé pour tout afficher sur une page
        super().__init__(object_list, 10, *args, **kwargs)


@admin.register(HoneypotLog)
class HoneypotLogAdmin(admin.ModelAdmin):
    list_display = ('timestamp', 'attack_type', 'ip_address', 'username', 'country', 'user_agent')
    list_filter = ('attack_type', 'country', 'timestamp')
    search_fields = ('ip_address', 'username', 'password', 'user_agent')
    readonly_fields = ('created_at',)
    list_per_page = 10  # Pour les logs, on garde une pagination raisonnable
    
    def is_credential_attempt(self, obj):
        return obj.is_credential_attempt
    is_credential_attempt.boolean = True


@admin.register(BlockedIP)
class BlockedIPAdmin(admin.ModelAdmin):
    list_display = ('ip_address', 'timestamp', 'is_blocked', 'blocked_by')
    list_filter = ('is_blocked', 'timestamp')
    search_fields = ('ip_address',)
    list_editable = ('is_blocked',)  # Permet de cocher/décocher directement
    list_per_page = 999999  # Nombre très grand pour tout afficher
    
    def is_blocked(self, obj):
        return obj.is_blocked
    is_blocked.boolean = True
    is_blocked.short_description = "Est bloqué ?"

    fields = ('ip_address', 'is_blocked', 'blocked_by', 'timestamp')
    readonly_fields = ('timestamp',)
    
    # Désactiver complètement la pagination
    def get_paginator(self, request, queryset, per_page, orphans=0, allow_empty_first_page=True):
        return NoPaginationPaginator(queryset, per_page, orphans, allow_empty_first_page)
    
    # Ajouter la possibilité d'afficher tous les éléments via l'URL
    def changelist_view(self, request, extra_context=None):
        # Si paramètre 'all' dans l'URL, afficher tous les éléments
        if request.GET.get('all') == '1':
            request.GET = request.GET.copy()
            request.GET['_list_per_page'] = '999999'
        return super().changelist_view(request, extra_context)