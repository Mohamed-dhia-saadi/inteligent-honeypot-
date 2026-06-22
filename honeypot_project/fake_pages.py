from fastapi.responses import HTMLResponse

def fake_login():
    return HTMLResponse("""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Login - Admin Panel</title>
        <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
            
            body {
                font-family: 'Inter', system-ui, sans-serif;
                background: #f8f9fa;
                margin: 0;
                padding: 0;
                display: flex;
                justify-content: center;
                align-items: center;
                min-height: 100vh;
                color: #333;
            }
            .login-container {
                background: white;
                padding: 40px 35px;
                border-radius: 12px;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
                width: 100%;
                max-width: 400px;
                text-align: center;
                border: 1px solid #e0e0e0;
            }
            .logo {
                width: 60px;
                height: 60px;
                background: #1e40af;
                color: white;
                border-radius: 10px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 28px;
                font-weight: 600;
                margin-bottom: 20px;
            }
            h2 {
                margin: 0 0 8px 0;
                font-size: 24px;
                font-weight: 600;
                color: #1f2937;
            }
            .subtitle {
                color: #6b7280;
                font-size: 15px;
                margin-bottom: 35px;
            }
            .form-group {
                text-align: left;
                margin-bottom: 20px;
            }
            label {
                display: block;
                margin-bottom: 6px;
                font-size: 14px;
                font-weight: 500;
                color: #374151;
            }
            input {
                width: 100%;
                padding: 12px 14px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                font-size: 16px;
                transition: all 0.2s;
            }
            input:focus {
                outline: none;
                border-color: #3b82f6;
                box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
            }
            button {
                width: 100%;
                padding: 13px;
                background: #1e40af;
                color: white;
                border: none;
                border-radius: 8px;
                font-size: 16px;
                font-weight: 600;
                cursor: pointer;
                margin-top: 10px;
                transition: background 0.2s;
            }
            button:hover {
                background: #1e3a8a;
            }
            .error {
                color: #ef4444;
                font-size: 14px;
                margin-top: 12px;
                min-height: 20px;
            }
            .footer {
                margin-top: 30px;
                font-size: 13px;
                color: #9ca3af;
            }
        </style>
    </head>
    <body>
        <div class="login-container">
            <!-- Logo -->
            <div class="logo">AP</div>
            
            <h2>Admin Panel</h2>
            <p class="subtitle">Sign in to access the administration dashboard</p>
            
            <form method="post" action="/admin/login">
                <div class="form-group">
                    <label for="username">Username</label>
                    <input type="text" id="username" name="username" placeholder="Enter your username" required autocomplete="off">
                </div>
                
                <div class="form-group">
                    <label for="password">Password</label>
                    <input type="password" id="password" name="password" placeholder="Enter your password" required autocomplete="off">
                </div>
                
                <button type="submit">Sign In</button>
            </form>
            
            <div class="error" id="error-msg"></div>
            
            <div class="footer">
                © 2026 Secure Systems Inc. • All rights reserved<br>
                Unauthorized access is strictly prohibited
            </div>
        </div>

        <script>
            const form = document.querySelector('form');
            form.addEventListener('submit', () => {
                setTimeout(() => {
                    document.getElementById('error-msg').textContent = 'Invalid username or password. Please try again.';
                }, 700);
            });
        </script>
    </body>
    </html>
    """)

def fake_admin():
    return HTMLResponse("""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <title>Admin Dashboard</title>
        <style>
            body { 
                font-family: 'Inter', system-ui, sans-serif; 
                background: #f8f9fa; 
                color: #1f2937; 
                padding: 40px; 
            }
            h1 { color: #1e40af; }
            .card { 
                background: white; 
                padding: 25px; 
                border-radius: 12px; 
                box-shadow: 0 4px 15px rgba(0,0,0,0.05);
                margin: 20px 0; 
            }
        </style>
    </head>
    <body>
        <h1>Admin Dashboard</h1>
        <div class="card">
            <p><strong>System Status:</strong> Operational</p>
            <p><strong>Database:</strong> Connected</p>
            <p><strong>Server Uptime:</strong> 127 days</p>
            <p><strong>Last Login:</strong> Just now</p>
        </div>
        <p>Welcome back. All activities are being logged for security.</p>
    </body>
    </html>
    """)