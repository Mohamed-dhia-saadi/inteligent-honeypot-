// src/App.tsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login         from './pages/Login';
import Dashboard     from './pages/Dashboard';
import AttackLogs    from './pages/AttackLogs';
import BlockedIPs    from './pages/BlockedIPs';
import LoginEvents   from './pages/LoginEvents';
import Users         from './pages/Users';
import Groups        from './pages/Groups';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />

          {/* ── ADMIN routes (is_staff ou is_superuser) ── */}
          <Route path="/admin/dashboard"    element={<ProtectedRoute requiredRole="admin"><Dashboard   /></ProtectedRoute>} />
          <Route path="/admin/attack-logs"  element={<ProtectedRoute requiredRole="admin"><AttackLogs  /></ProtectedRoute>} />
          <Route path="/admin/blocked-ips"  element={<ProtectedRoute requiredRole="admin"><BlockedIPs  /></ProtectedRoute>} />
          <Route path="/admin/login-events" element={<ProtectedRoute requiredRole="admin"><LoginEvents /></ProtectedRoute>} />
          <Route path="/admin/users"        element={<ProtectedRoute requiredRole="admin"><Users       /></ProtectedRoute>} />
          <Route path="/admin/groups"       element={<ProtectedRoute requiredRole="admin"><Groups      /></ProtectedRoute>} />

          {/* ── USER routes (lecture seule) ── */}
          <Route path="/user/dashboard"   element={<ProtectedRoute requiredRole="user"><Dashboard  /></ProtectedRoute>} />
          <Route path="/user/attack-logs" element={<ProtectedRoute requiredRole="user"><AttackLogs /></ProtectedRoute>} />

          {/* Redirects */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;