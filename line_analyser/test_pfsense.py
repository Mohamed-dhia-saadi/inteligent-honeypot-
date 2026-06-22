# test_pfsense_complete.py
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
import time

PFSENSE_URL = "http://192.168.1.157"
PFSENSE_USER = "admin"
PFSENSE_PASS = "dhia1234"

print("=" * 60)
print("TEST COMPLET DE CONNEXION PFSENSE")
print("=" * 60)

options = Options()
options.add_argument("--start-maximized")
options.add_argument("--ignore-certificate-errors")
options.add_argument("--allow-insecure-localhost")

driver = webdriver.Chrome(options=options)
wait = WebDriverWait(driver, 10)

try:
    # 1. Tester l'accès à la page
    print("\n1. Accès à la page pfSense...")
    driver.get(PFSENSE_URL)
    time.sleep(5)
    print(f"   URL: {driver.current_url}")
    print(f"   Titre: {driver.title}")
    driver.save_screenshot("step1_pfsense_page.png")
    print("   ✅ Capture: step1_pfsense_page.png")
    
    # 2. Vérifier si c'est une page de login ou une erreur
    page_source = driver.page_source.lower()
    
    if "login" in page_source:
        print("\n2. Page de login détectée")
    elif "certificate" in page_source or "security" in page_source:
        print("\n2. Page d'avertissement SSL détectée")
        try:
            driver.find_element(By.ID, "details-button").click()
            time.sleep(1)
            driver.find_element(By.ID, "proceed-link").click()
            time.sleep(3)
            print("   ✅ SSL contourné")
        except:
            print("   ⚠️ Impossible de contourner SSL")
    else:
        print(f"\n2. Page inconnue: {driver.title}")
    
    # 3. Chercher tous les formulaires
    print("\n3. Recherche des éléments du formulaire...")
    
    # Chercher username
    username_selectors = [
        (By.ID, "usernamefld"),
        (By.NAME, "usernamefld"),
        (By.CSS_SELECTOR, "input[name='username']"),
        (By.CSS_SELECTOR, "input[type='text']"),
        (By.XPATH, "//input[@placeholder*='username' or @placeholder*='Username']")
    ]
    
    username_field = None
    for by, selector in username_selectors:
        try:
            username_field = driver.find_element(by, selector)
            print(f"   ✅ Username trouvé avec: {by}={selector}")
            break
        except:
            continue
    
    if not username_field:
        print("   ❌ Username NON trouvé!")
        # Afficher tous les inputs
        inputs = driver.find_elements(By.TAG_NAME, "input")
        print(f"   Inputs trouvés: {len(inputs)}")
        for inp in inputs:
            print(f"      - id: {inp.get_attribute('id')}, name: {inp.get_attribute('name')}, type: {inp.get_attribute('type')}")
    
    # Chercher password
    password_selectors = [
        (By.ID, "passwordfld"),
        (By.NAME, "passwordfld"),
        (By.CSS_SELECTOR, "input[name='password']"),
        (By.CSS_SELECTOR, "input[type='password']")
    ]
    
    password_field = None
    for by, selector in password_selectors:
        try:
            password_field = driver.find_element(by, selector)
            print(f"   ✅ Password trouvé avec: {by}={selector}")
            break
        except:
            continue
    
    if not password_field:
        print("   ❌ Password NON trouvé!")
    
    # Chercher bouton submit
    submit_selectors = [
        (By.CSS_SELECTOR, "button[type='submit']"),
        (By.CSS_SELECTOR, "input[type='submit']"),
        (By.XPATH, "//button[contains(text(), 'Login')]"),
        (By.XPATH, "//button[contains(text(), 'Sign')]")
    ]
    
    submit_btn = None
    for by, selector in submit_selectors:
        try:
            submit_btn = driver.find_element(by, selector)
            print(f"   ✅ Submit trouvé avec: {by}={selector}")
            break
        except:
            continue
    
    if not submit_btn:
        print("   ❌ Submit NON trouvé!")
    
    # 4. Tenter la connexion
    if username_field and password_field and submit_btn:
        print("\n4. Tentative de connexion...")
        username_field.clear()
        username_field.send_keys(PFSENSE_USER)
        print("   ✅ Username entré")
        
        password_field.clear()
        password_field.send_keys(PFSENSE_PASS)
        print("   ✅ Password entré")
        
        submit_btn.click()
        time.sleep(5)
        
        driver.save_screenshot("step4_after_login.png")
        print("   ✅ Capture: step4_after_login.png")
        
        # Vérifier le résultat
        current_url = driver.current_url.lower()
        if "dashboard" in current_url or "index" in current_url:
            print("\n✅✅✅ CONNEXION RÉUSSIE !!! ✅✅✅")
        else:
            print(f"\n❌ Échec de connexion. URL: {current_url}")
            # Vérifier si message d'erreur
            try:
                error = driver.find_element(By.CLASS_NAME, "alert-danger")
                print(f"   Message d'erreur: {error.text}")
            except:
                pass
    else:
        print("\n❌ Impossible de se connecter - éléments manquants")
    
    # 5. Tester l'accès à la page des alias
    print("\n5. Test accès à la page des alias...")
    driver.get(f"{PFSENSE_URL}/firewall_aliases.php")
    time.sleep(5)
    driver.save_screenshot("step5_aliases.png")
    print("   ✅ Capture: step5_aliases.png")
    
    if "alias" in driver.current_url.lower():
        print("   ✅ Page des alias accessible")
        
        # Chercher l'alias Honeypot_Blocked
        try:
            alias_elem = driver.find_element(By.XPATH, f"//td[contains(text(), 'Honeypot_Blocked')]")
            print("   ✅ Alias 'Honeypot_Blocked' trouvé!")
        except:
            print("   ❌ Alias 'Honeypot_Blocked' NON trouvé!")
            
            # Afficher les alias existants
            rows = driver.find_elements(By.XPATH, "//tr")
            print("   Alias existants:")
            for row in rows:
                if "Honeypot" in row.text or "Blocked" in row.text:
                    print(f"      {row.text[:100]}")
    
except Exception as e:
    print(f"\n❌ ERREUR: {e}")
    driver.save_screenshot("error.png")
    print("   Capture: error.png")

finally:
    print("\n" + "=" * 60)
    input("Appuyez sur Entrée pour fermer le navigateur...")
    driver.quit()
    