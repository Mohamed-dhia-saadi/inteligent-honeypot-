// src/components/Layout.tsx
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();
  const navigate  = useNavigate();

  const basePath = isAdmin ? '/admin' : '/user';

  const adminNav = [
    { path: '/admin/dashboard',    label: 'Dashboard',     icon: '📊' },
    { path: '/admin/attack-logs',  label: 'Attack Logs',   icon: '⚠️' },
    { path: '/admin/blocked-ips',  label: 'Blocked IPs',   icon: '🚫' },
    { path: '/admin/users',        label: 'Utilisateurs',  icon: '👥' },
  ];

  const userNav = [
    { path: '/user/dashboard',   label: 'Dashboard',   icon: '📊' },
    { path: '/user/attack-logs', label: 'Attack Logs', icon: '⚠️' },
  ];

  const navItems = isAdmin ? adminNav : userNav;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-black flex">

      {/* ── Sidebar ── */}
      <aside className="w-72 bg-zinc-950 border-r border-zinc-800 min-h-screen flex flex-col">
        <div className="p-8 flex-1">

          {/* Logo */}
          <div className="flex items-center gap-4 mb-10">
            <div className="w-11 h-11 bg-cyan-400 rounded-2xl flex items-center justify-center text-black font-bold text-xl">
              LA
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Line Analyser</h1>
              <p className="text-zinc-500 text-xs">
                {isAdmin ? '🔴 Espace Admin' : '🟢 Espace Utilisateur'}
              </p>
            </div>
          </div>

          {/* Nav */}
          <nav className="space-y-1">
            {navItems.map(item => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all text-sm ${
                    active
                      ? 'bg-cyan-400/10 text-cyan-400 font-medium border border-cyan-400/20'
                      : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                  {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User info at bottom */}
        <div className="p-6 border-t border-zinc-800">
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${
              isAdmin ? 'bg-cyan-400/20 text-cyan-400' : 'bg-green-400/20 text-green-400'
            }`}>
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{user?.username}</p>
              <p className={`text-xs ${isAdmin ? 'text-cyan-400' : 'text-green-400'}`}>
                {isAdmin ? 'Administrateur' : 'Utilisateur'}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2.5 bg-red-600/20 hover:bg-red-600/40 text-red-400 rounded-xl text-sm font-medium transition"
          >
            ⏏ Déconnexion
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="flex-1 flex flex-col min-w-0">

        {/* Header */}
        <header className="bg-zinc-950 border-b border-zinc-800 px-10 py-5 flex items-center justify-between sticky top-0 z-10">
          <h2 className="text-xl font-semibold text-white">
            {navItems.find(i => i.path === location.pathname)?.label || 'Dashboard'}
          </h2>
          <div className="flex items-center gap-4 text-sm text-zinc-400">
            <span>{new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 p-10 overflow-auto">
          {children}
        </div>
      </main>

    </div>
  );
};

export default Layout;