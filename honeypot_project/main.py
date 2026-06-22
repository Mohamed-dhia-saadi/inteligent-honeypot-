from fastapi import FastAPI, Request, Form
from logger import log_attack
from fake_pages import fake_login

app = FastAPI(title="Smart Honeypot - Auto Attack Detection")

# Root = Fake Professional Login
@app.get("/")
async def home(request: Request):
    log_attack(request, {"path": "/"})
    return fake_login()

# Fake API
@app.get("/api/status")
async def api_status(request: Request):
    log_attack(request, {"path": "/api/status"})
    return {"status": "running", "db": "connected"}

# Login Page
@app.get("/admin/login")
async def admin_login_page(request: Request):
    log_attack(request, {"path": "/admin/login"})
    return fake_login()

@app.post("/admin/login")
async def admin_login(request: Request, username: str = Form(...), password: str = Form(...)):
    log_attack(request, {
        "path": "/admin/login",
        "username": username,
        "password": password
    })
    return fake_login()   # shows error message

# Fake Dashboard
@app.get("/admin/dashboard")
async def admin_dashboard(request: Request):
    log_attack(request, {"path": "/admin/dashboard"})
    return fake_admin()

# Catch-all + smart detection
@app.api_route("/{path:path}", methods=["GET", "POST", "PUT", "DELETE", "HEAD", "OPTIONS"])
async def catch_all(request: Request, path: str):
    log_attack(request, {
        "path": path or "/",
        "query": dict(request.query_params)
    })
    return {"status": "ok"}