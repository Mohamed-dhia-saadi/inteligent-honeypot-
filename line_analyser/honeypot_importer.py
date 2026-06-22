#!/usr/bin/env python
"""Automatic honeypot log importer (watcher) for Django."""

import argparse
import json
import os
import sys
import time
from datetime import datetime
from pathlib import Path

from watchdog.events import FileSystemEventHandler
from watchdog.observers import Observer

# Setup Django
BASE_DIR = Path(__file__).resolve().parent
sys.path.append(str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "line_analyser.settings")

import django

django.setup()

from django.utils import timezone

from server.models import BlockedIP, HoneypotLog

# Configuration
LOG_FILE = Path(r"C:\Users\dhia bianco rosso\Desktop\projet de stage\honeypot_project\logs\attacks.json")
STATE_FILE = LOG_FILE.with_suffix(".import_state.json")

print("=" * 70)
print("HONEYPOT LOG IMPORTER - IMPORT INCREMENTAL")
print("=" * 70)
print(f"Log file: {LOG_FILE}")
print(f"State file: {STATE_FILE}")
print("=" * 70)

# Créer le dossier si nécessaire
LOG_FILE.parent.mkdir(parents=True, exist_ok=True)
if not LOG_FILE.exists():
    LOG_FILE.touch()
    print("[OK] Fichier de log créé")


def parse_timestamp(ts_str):
    """Convertit un timestamp en datetime aware."""
    if not ts_str:
        return timezone.now()
    try:
        if ts_str.endswith("Z"):
            ts_str = ts_str.replace("Z", "+00:00")
        dt = datetime.fromisoformat(ts_str)
        if dt.tzinfo is None:
            dt = timezone.make_aware(dt)
        return dt
    except Exception:
        return timezone.now()


def load_state():
    """Charge l'état de lecture incrémentale du fichier JSON."""
    if not STATE_FILE.exists():
        return {"offset": 0, "remainder": ""}

    try:
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            state = json.load(f)
        return {
            "offset": int(state.get("offset", 0)),
            "remainder": str(state.get("remainder", "")),
        }
    except Exception:
        return {"offset": 0, "remainder": ""}


def save_state(offset, remainder=""):
    """Sauvegarde la position de lecture courante."""
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump({"offset": int(offset), "remainder": remainder}, f, ensure_ascii=False, indent=2)


def import_single_line(data):
    """Importe une seule ligne dans les deux tables."""
    try:
        ip = data.get("public_ip") or data.get("ip_address")
        if not ip:
            print("   [SKIP] Pas d'IP dans la ligne")
            return False

        attack_type = data.get("type", "unknown")
        timestamp = parse_timestamp(data.get("timestamp_utc"))

        print(f"\n   IP: {ip} | Type: {attack_type}")

        # 1. HoneypotLog
        try:
            log = HoneypotLog(
                ip_address=ip,
                attack_type=str(attack_type)[:80],
                timestamp=timestamp,
                username=(data.get("username") or "")[:255],
                password=(data.get("password") or "")[:512],
                user_agent=(data.get("user_agent") or "")[:500],
                http_method=(data.get("method") or "")[:10],
                path=(data.get("path") or "")[:512],
                confidence=(data.get("confidence") or "medium")[:20],
                source="",
            )

            geo = data.get("geo", {}) or {}
            log.country = geo.get("country", "")[:100]
            log.region = geo.get("region", "")[:100]
            log.city = geo.get("city", "")[:100]
            log.org = geo.get("org", "")[:200]

            log.save()
            print(f"      [OK] HoneypotLog créé (ID: {log.id})")
        except Exception as e:
            print(f"      [ERROR] HoneypotLog: {e}")
            return False

        # 2. BlockedIP
        try:
            blocked, created = BlockedIP.objects.update_or_create(
                ip_address=ip,
                defaults={
                    "is_blocked": False,
                    "blocked_by": "Auto-import",
                    "timestamp": timestamp,
                    "reason": f"Ajouté depuis honeypot: {attack_type}",
                    "notes": f"Importé le {timezone.now()}",
                },
            )
            if created:
                print("      [OK] BlockedIP créé")
            else:
                print("      [UPDATE] BlockedIP mis à jour")
        except Exception as e:
            print(f"      [ERROR] BlockedIP: {e}")
            return False

        return True
    except Exception as e:
        print(f"   [ERROR] Général: {e}")
        return False


def import_new_lines(force=False):
    """Importe uniquement les nouvelles lignes ajoutées au fichier JSON."""
    if not LOG_FILE.exists():
        print(f"[ERROR] Fichier introuvable: {LOG_FILE}")
        return 0, 0

    print("\n[START] Lecture des nouvelles lignes du fichier JSON...")

    try:
        current_size = LOG_FILE.stat().st_size
    except Exception as e:
        print(f"[ERROR] Impossible de lire la taille du fichier: {e}")
        return 0, 0

    state = {"offset": 0, "remainder": ""} if force else load_state()
    offset = int(state.get("offset", 0))
    remainder = str(state.get("remainder", ""))

    if force:
        print("[FORCE] Mode forcé - réimport depuis le début")
    elif current_size < offset:
        print("[INFO] Le fichier a été tronqué ou remplacé - réinitialisation de l'état")
        offset = 0
        remainder = ""

    try:
        with open(LOG_FILE, "r", encoding="utf-8") as f:
            f.seek(offset)
            chunk = f.read()
    except Exception as e:
        print(f"[ERROR] Impossible de lire: {e}")
        return 0, 0

    data_block = remainder + chunk
    complete_lines = data_block.splitlines(keepends=True)

    if complete_lines and not complete_lines[-1].endswith(("\n", "\r")):
        remainder = complete_lines.pop()
    else:
        remainder = ""

    lines = [line.rstrip("\r\n") for line in complete_lines if line.strip()]
    print(f"[INFO] {len(lines)} nouvelle(s) ligne(s) trouvée(s) depuis l'offset {offset}")

    imported = 0
    errors = 0
    skipped = 0

    for i, line in enumerate(lines):
        line = line.strip()
        if not line:
            skipped += 1
            continue

        print(f"\n[LINE {i + 1}/{len(lines)}]")
        try:
            data = json.loads(line)
            if import_single_line(data):
                imported += 1
            else:
                errors += 1
        except json.JSONDecodeError as e:
            print(f"   [ERROR] JSON invalide: {e}")
            errors += 1

    try:
        save_state(LOG_FILE.stat().st_size, remainder)
        print(f"[STATE] Position enregistrée: {LOG_FILE.stat().st_size}")
    except Exception as e:
        print(f"[WARN] Impossible de sauvegarder l'état: {e}")

    print("\n" + "=" * 70)
    print("RESUME FINAL")
    print("=" * 70)
    print(f"✅ Importés: {imported}")
    print(f"❌ Erreurs: {errors}")
    print(f"⏭️  Lignes vides: {skipped}")
    print(f"📊 Total HoneypotLog: {HoneypotLog.objects.count()}")
    print(f"📊 Total BlockedIP: {BlockedIP.objects.count()}")
    print("=" * 70)

    return imported, errors


def add_test_entry():
    """Ajoute une entrée de test dans le fichier."""
    test_entry = {
        "timestamp_utc": timezone.now().isoformat(),
        "type": "test_attack",
        "public_ip": f"192.168.1.{int(time.time()) % 255}",
        "username": "testuser",
        "password": "testpass123",
        "confidence": "high",
        "geo": {
            "country": "France",
            "region": "Paris",
            "city": "Paris",
        },
    }

    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(json.dumps(test_entry) + "\n")

    print(f"\n[TEST] Entrée ajoutée pour {test_entry['public_ip']}")


def show_stats():
    """Affiche les statistiques."""
    print("\n" + "=" * 70)
    print("STATISTIQUES")
    print("=" * 70)
    print(f"📊 HoneypotLog: {HoneypotLog.objects.count()}")
    print(f"📊 BlockedIP: {BlockedIP.objects.count()}")

    print("\n📋 Dernières IPs importées:")
    for log in HoneypotLog.objects.all().order_by("-timestamp")[:10]:
        print(f"   {log.timestamp.strftime('%Y-%m-%d %H:%M:%S')} | {log.ip_address} | {log.attack_type}")

    print("=" * 70)


class LogHandler(FileSystemEventHandler):
    def on_modified(self, event):
        if event.src_path == str(LOG_FILE):
            print("\n[WATCHER] 🔔 Fichier modifié - import des nouvelles lignes...")
            import_new_lines(force=False)


def start_watcher():
    """Démarre le watcher."""
    print("\n[INIT] Démarrage de l'importateur...")

    if not STATE_FILE.exists():
        import_new_lines(force=False)
    else:
        print("[INIT] État existant détecté - reprise en mode incrémental")

    handler = LogHandler()
    observer = Observer()
    observer.schedule(handler, path=str(LOG_FILE.parent), recursive=False)
    observer.start()

    print(f"\n[WATCHER] Surveillance active: {LOG_FILE}")
    print("[WATCHER] Ctrl+C pour arrêter\n")

    try:
        while True:
            time.sleep(30)
            print(
                f"[ALIVE] {timezone.now().strftime('%H:%M:%S')} | HoneypotLog: {HoneypotLog.objects.count()} | BlockedIP: {BlockedIP.objects.count()}"
            )
    except KeyboardInterrupt:
        observer.stop()
    observer.join()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Honeypot Log Importer")
    parser.add_argument("--force", action="store_true", help="Forcer l'import depuis le début du fichier")
    parser.add_argument("--test", action="store_true", help="Ajouter une entrée de test")
    parser.add_argument("--stats", action="store_true", help="Afficher les statistiques")

    args = parser.parse_args()

    if args.force:
        print("[FORCE] Mode forcé - réimport complet depuis le début")
        import_new_lines(force=True)
    elif args.test:
        add_test_entry()
        print("\n[INFO] Lancez l'import pour traiter la nouvelle entrée:")
        print("   python honeypot_importer.py --force")
    elif args.stats:
        show_stats()
    else:
        start_watcher()
    
    parser = argparse.ArgumentParser(description='Honeypot Log Importer')
    parser.add_argument('--force', action='store_true', help='Forcer l\'import de TOUTES les lignes (ignorer les IPs déjà traitées)')
    parser.add_argument('--test', action='store_true', help='Ajouter une entrée de test')
    parser.add_argument('--stats', action='store_true', help='Afficher les statistiques')
    
    args = parser.parse_args()
    
    if args.force:
        print("[FORCE] Mode forcé - Réimport complet de TOUTES les lignes")
        import_all_lines(force=True)
    elif args.test:
        add_test_entry()
        print("\n[INFO] Lancez l'import pour traiter la nouvelle entrée:")
        print("   python honeypot_importer.py --force")
    elif args.stats:
        show_stats()
    else:
        start_watcher()