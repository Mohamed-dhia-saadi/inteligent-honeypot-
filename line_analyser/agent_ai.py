# ====================== AGENT IA v14 - PFSENSE CORRIGÉ ======================

import os
import sys
import time
import traceback
from datetime import datetime
from pathlib import Path

# ====================== SETUP DJANGO ======================
BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'line_analyser.settings')

import django
django.setup()

# ====================== IMPORTS SELENIUM ======================
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager

# ====================== IMPORTS DJANGO ======================
from django.utils import timezone
from server.models import BlockedIP

# ====================== CONFIGURATION ======================
DJANGO_URL      = "http://192.168.1.166:8000/admin/"
DJANGO_USER     = "dhia"
DJANGO_PASS     = "dhiadhia"

PFSENSE_URL     = "http://192.168.1.157"
PFSENSE_USER    = "admin"
PFSENSE_PASS    = "dhia1234"

ALIAS_NAME      = "Honeypot_Blocked"

# ====================== LOGGER ======================

def log(msg):
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line)
    try:
        log_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "agent_ai.log")
        with open(log_path, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except:
        pass

# ====================== SELENIUM ======================

def create_driver():
    options = Options()
    options.add_argument("--start-maximized")
    options.add_argument("--ignore-certificate-errors")
    options.add_argument("--allow-insecure-localhost")
    options.add_argument("--disable-blink-features=AutomationControlled")
    options.add_experimental_option("excludeSwitches", ["enable-automation"])
    options.add_experimental_option("useAutomationExtension", False)

    log("🚗 Initialisation du navigateur Chrome...")

    try:
        # Selenium Manager / Chrome installé localement : chemin le plus rapide quand il fonctionne.
        driver = webdriver.Chrome(options=options)
        log("✅ Navigateur Chrome initialisé sans téléchargement externe")
        return driver
    except Exception as local_error:
        log(f"   ℹ️ Démarrage local impossible: {local_error}")
        log("   ↪ Tentative avec webdriver_manager...")

    service = Service(ChromeDriverManager().install())
    driver = webdriver.Chrome(service=service, options=options)
    log("✅ Navigateur Chrome initialisé avec webdriver_manager")
    return driver

# ====================== DJANGO ======================

def login_django(driver, wait):
    log("🌐 Connexion à Django Admin...")
    driver.get(DJANGO_URL)
    time.sleep(2)
    wait.until(EC.presence_of_element_located((By.ID, "id_username"))).send_keys(DJANGO_USER)
    driver.find_element(By.ID, "id_password").send_keys(DJANGO_PASS)
    driver.find_element(By.CSS_SELECTOR, "input[type=submit]").click()
    time.sleep(3)
    log("✅ Connecté à Django Admin")

# ====================== ORM ======================

def mark_all_ips_with_orm(ips):
    log("\n" + "=" * 70)
    log("📝 MARQUAGE AVEC DJANGO ORM")
    log("=" * 70)

    success_count = 0
    now = timezone.now()

    for i, ip in enumerate(ips):
        try:
            obj, created = BlockedIP.objects.update_or_create(
                ip_address=ip,
                defaults={
                    "is_blocked": True,
                    "blocked_by": "Agent AI",
                    "timestamp": now,
                    "reason": "Blocked by pfSense Agent"
                }
            )
            success_count += 1
            if created:
                log(f"   ✅ [{i+1}/{len(ips)}] {ip} - CRÉÉ")
            else:
                log(f"   ✅ [{i+1}/{len(ips)}] {ip} - MIS À JOUR")

        except Exception as e:
            log(f"    [{i+1}/{len(ips)}] {ip}: {e}")

    log(f"\n📊 Résultat: {success_count}/{len(ips)} IPs marquées")
    return success_count


def _row_is_blocked(row):
    """Retourne True si la ligne Django admin indique déjà is_blocked=True."""
    try:
        boolean_cell = row.find_elements(By.CSS_SELECTOR, "td.field-is_blocked")
        if boolean_cell:
            cell = boolean_cell[0]

            # Django admin peut rendre le booléen soit en checkbox éditable, soit en icône True/False.
            checkboxes = cell.find_elements(By.CSS_SELECTOR, "input[type='checkbox']")
            if checkboxes:
                return checkboxes[0].is_selected()

            true_icons = cell.find_elements(By.CSS_SELECTOR, "img[alt='True'], .icon-yes, .yes")
            if true_icons:
                return True

            false_icons = cell.find_elements(By.CSS_SELECTOR, "img[alt='False'], .icon-no, .no")
            if false_icons:
                return False

            cell_text = cell.text.strip().lower()
            if cell_text in {"true", "yes", "1", "blocked", "oui", "vrai"}:
                return True
            if cell_text in {"false", "no", "0", "unblocked", "non", "faux"}:
                return False
    except Exception:
        pass

    return False

# ====================== PFSENSE ======================

def _pfsense_is_logged_in(driver):
    """Vérifie si une session pfSense active est détectable."""
    current = driver.current_url
    logged_in_paths = ["index.php", "dashboard", "firewall", "system", "services", "status"]
    if any(p in current for p in logged_in_paths) and "login" not in current:
        return True
    for sel in ["#topnavbar", "#navigation", ".navbar", "#menu", "a[href*='logout']"]:
        if driver.find_elements(By.CSS_SELECTOR, sel):
            return True
    return False


def login_pfsense(driver, wait):
    """Connexion à pfSense - VERSION CORRIGÉE v3 (CSRF + détection améliorée)"""
    log(f"🔐 Connexion à pfSense ({PFSENSE_URL})...")

    # Charger /index.php pour récupérer le token CSRF
    driver.get(f"{PFSENSE_URL}/index.php")
    time.sleep(3)

    # Vérifier qu'on est bien sur la page de login
    login_fields = driver.find_elements(By.ID, "usernamefld")
    if not login_fields:
        log("   ℹ️ Pas de formulaire de login — vérification session active...")
        if _pfsense_is_logged_in(driver):
            log("✅ Déjà connecté à pfSense")
            return True
        log(" Page inattendue, impossible de se connecter")
        return False

    log("   Page de login détectée...")
    try:
        # Log si un token CSRF est présent (pfSense 2.5+)
        csrf_inputs = driver.find_elements(By.NAME, "__csrf_magic")
        if csrf_inputs:
            log("   ✅ Token CSRF trouvé")

        # Remplir username
        username_field = wait.until(EC.element_to_be_clickable((By.ID, "usernamefld")))
        username_field.clear()
        username_field.send_keys(PFSENSE_USER)
        log(f"   ✅ Username: {PFSENSE_USER}")

        # Remplir password
        password_field = driver.find_element(By.ID, "passwordfld")
        password_field.clear()
        password_field.send_keys(PFSENSE_PASS)
        log("   ✅ Password entré")

        # Soumettre via JS (contourne les blocages anti-automation)
        driver.execute_script("""
            var btn = document.querySelector('button[name="login"], input[name="login"], button[type="submit"]');
            if (btn) { btn.click(); }
            else { document.querySelector('form').submit(); }
        """)
        log("   ✅ Formulaire soumis")

    except Exception as e:
        log(f"    Erreur remplissage formulaire: {e}")
        return False

    # Polling post-login sur 15 secondes
    for attempt in range(15):
        time.sleep(1)
        if _pfsense_is_logged_in(driver):
            log("✅ Connecté à pfSense avec succès")
            return True
        if driver.find_elements(By.ID, "usernamefld"):
            log(" Toujours sur la page de login — vérifiez PFSENSE_USER / PFSENSE_PASS")
            return False

    log(f" Connexion pfSense échouée après attente. URL: {driver.current_url}")
    return False


def open_alias(driver, wait):
    log(f"🔍 Recherche de l'alias '{ALIAS_NAME}'...")

    driver.get(f"{PFSENSE_URL}/firewall_aliases.php")
    time.sleep(4)

    try:
        wait.until(EC.presence_of_element_located((By.TAG_NAME, "table")))

        rows = driver.find_elements(By.XPATH, "//table//tr")
        log(f"   → {len(rows)} ligne(s) dans le tableau")

        for row in rows:
            cells = row.find_elements(By.TAG_NAME, "td")
            if not cells:
                continue
            alias_cell = cells[0] if cells else None
            if alias_cell and ALIAS_NAME in alias_cell.text:
                log(f"    Alias '{ALIAS_NAME}' trouvé")
                try:
                    edit_link = row.find_element(
                        By.XPATH, ".//a[contains(@href, 'edit') or contains(@title, 'Edit')]"
                    )
                    driver.execute_script("arguments[0].click();", edit_link)
                    time.sleep(3)
                    log(f"    Alias ouvert en édition")
                    return True
                except:
                    links = row.find_elements(By.TAG_NAME, "a")
                    for link in links:
                        href = link.get_attribute("href") or ""
                        if "edit" in href:
                            driver.execute_script("arguments[0].click();", link)
                            time.sleep(3)
                            log(f"    Alias ouvert via lien alternatif")
                            return True

        log(f"    Alias '{ALIAS_NAME}' non trouvé dans le tableau")
        log("   📋 Alias disponibles:")
        for row in rows:
            try:
                first_cell = row.find_element(By.XPATH, ".//td[1]")
                if first_cell.text.strip():
                    log(f"      - {first_cell.text.strip()}")
            except:
                pass
        return False

    except Exception as e:
        log(f"    Erreur: {e}")
        return False


def add_ip_to_alias(driver, ip):
    log(f"   ➕ Ajout de {ip}...")

    # Vérifier si l'IP est déjà présente
    try:
        ip_inputs = driver.find_elements(By.XPATH, "//input[contains(@name, 'address')]")
        for inp in ip_inputs:
            if inp.get_attribute("value") == ip:
                log(f"    IP déjà présente")
                return True
    except:
        pass

    # Cliquer sur "Add row"
    try:
        add_btn = driver.find_element(By.ID, "addrow")
        driver.execute_script("arguments[0].click();", add_btn)
        time.sleep(1.5)
        log(f"   ➕ Nouvelle ligne ajoutée")
    except:
        try:
            add_btn = driver.find_element(By.XPATH, "//button[contains(., 'Add')]")
            driver.execute_script("arguments[0].click();", add_btn)
            time.sleep(1.5)
        except Exception as e:
            log(f"    Impossible d'ajouter une ligne: {e}")
            return False

    # Remplir le dernier champ vide
    try:
        ip_inputs = driver.find_elements(By.XPATH, "//input[contains(@name, 'address')]")
        for inp in reversed(ip_inputs):
            if not inp.get_attribute("value"):
                inp.send_keys(ip)
                log(f"    IP {ip} ajoutée")
                return True
    except Exception as e:
        log(f"    Erreur saisie IP: {e}")
        return False

    return False


def save_alias(driver):
    log(f"   💾 Sauvegarde de l'alias...")

    try:
        save_btn = driver.find_element(By.ID, "save")
        driver.execute_script("arguments[0].scrollIntoView(true);", save_btn)
        time.sleep(1)
        driver.execute_script("arguments[0].click();", save_btn)
        log(f"    Alias sauvegardé")
        time.sleep(3)
        return True
    except:
        try:
            save_btn = driver.find_element(By.XPATH, "//button[contains(., 'Save')]")
            driver.execute_script("arguments[0].click();", save_btn)
            log(f"    Alias sauvegardé")
            time.sleep(3)
            return True
        except Exception as e:
            log(f"    Erreur sauvegarde: {e}")
            return False


def apply_changes(driver):
    log(f"   🔄 Application des changements...")

    try:
        apply_btn = driver.find_element(By.ID, "apply")
        driver.execute_script("arguments[0].click();", apply_btn)
        log(f"    Changements appliqués")
        time.sleep(5)
        return True
    except:
        try:
            apply_btn = driver.find_element(By.XPATH, "//button[contains(., 'Apply')]")
            driver.execute_script("arguments[0].click();", apply_btn)
            log(f"    Changements appliqués")
            time.sleep(5)
            return True
        except:
            log(f"   ℹ️ Pas de bouton Apply nécessaire")
            return True


def block_all_ips_in_pfsense(driver, wait, ips):
    log(f"\n🛡️ BLOCAGE PFSENSE - {len(ips)} IP(s)")

    if not login_pfsense(driver, wait):
        log(" Échec connexion pfSense")
        return []

    if not open_alias(driver, wait):
        log(" Alias non trouvé")
        return []

    blocked = []
    for i, ip in enumerate(ips):
        log(f"   [{i+1}/{len(ips)}] Traitement {ip}...")
        if add_ip_to_alias(driver, ip):
            blocked.append(ip)
        time.sleep(0.5)

    if not blocked:
        log(" Aucune IP ajoutée")
        return []

    if not save_alias(driver):
        log(" Échec sauvegarde")
        return []

    apply_changes(driver)

    log(f"\n   ✅ {len(blocked)}/{len(ips)} IP(s) bloquées")
    return blocked

# ====================== AGENT PRINCIPAL ======================

def run_agent():
    log("=" * 70)
    log("🤖 AGENT IA v14 - PFSENSE CORRIGÉ")
    log("=" * 70)

    driver = None
    try:
        log("🚀 Démarrage du driver Selenium...")
        driver = create_driver()
        log("✅ Driver Selenium prêt")
        wait = WebDriverWait(driver, 30)

        # ÉTAPE 1: Lire les IPs depuis Django Admin
        login_django(driver, wait)
        driver.get(DJANGO_URL + "server/blockedip/?all=1&_list_per_page=10000")
        time.sleep(3)

        all_ips = []
        rows = driver.find_elements(By.CSS_SELECTOR, "#result_list tbody tr")
        log(f"→ {len(rows)} ligne(s) trouvée(s)")

        for row in rows:
            try:
                ip = row.find_element(By.CSS_SELECTOR, "th.field-ip_address").text.strip()
                if ip and ip not in ["127.0.0.1", "localhost"]:
                    if _row_is_blocked(row):
                        log(f"   ⏭️ IP ignorée (déjà bloquée): {ip}")
                        continue
                    all_ips.append(ip)
                    log(f"   ✅ IP trouvée: {ip}")
            except:
                continue

        if not all_ips:
            log("✅ Aucune IP trouvée — rien à faire")
            return

        log(f"\n🚀 {len(all_ips)} IP(s) à bloquer")

        # ÉTAPE 2: Bloquer dans pfSense
        blocked_ips = block_all_ips_in_pfsense(driver, wait, all_ips)

        if not blocked_ips:
            log("⚠️ Aucune IP bloquée dans pfSense")
            return

        # ÉTAPE 3: Marquer dans Django via ORM
        marked_count = mark_all_ips_with_orm(blocked_ips)

        # RÉSUMÉ FINAL
        log("\n" + "=" * 70)
        log("🎉 SUCCÈS !")
        log(f"📊 IPs trouvées     : {len(all_ips)}")
        log(f"📊 IPs bloquées     : {len(blocked_ips)}")
        log(f"📊 IPs marquées ORM : {marked_count}")
        log("=" * 70)

    except Exception as e:
        log(f" Erreur fatale: {e}")
        traceback.print_exc()
    finally:
        if driver:
            time.sleep(2)
            driver.quit()
            log("🔒 Navigateur fermé.")

# ====================== MAIN ======================

if __name__ == "__main__":
    log("=" * 70)
    log(" HONEYPOT AGENT ")
    log(" Connexion pfSense (CSRF + polling)")
    log(" Django ORM pour mise à jour")
    log("=" * 70)

    run_agent()
    log("\n👋 Agent terminé.")