// src/pages/Login.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { success, role } = await login(username, password);

    if (success && role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    } else if (success && role === 'user') {
      navigate('/user/dashboard', { replace: true });
    } else {
      setError('Identifiants incorrects. Veuillez réessayer.');
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="w-full max-w-md bg-zinc-950 rounded-3xl p-10 border border-zinc-800 shadow-2xl">

        {/* Logo */}
        <div className="flex items-center gap-4 mb-10">
          <div className="w-12 h-12 bg-cyan-400 rounded-2xl flex items-center justify-center text-black font-bold text-xl">
            LA
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Line Analyser</h1>
            <p className="text-zinc-500 text-sm">Système de détection d'intrusion</p>
          </div>
        </div>

        <h2 className="text-xl font-semibold text-white mb-8">Connexion</h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="bg-red-900/40 border border-red-600 text-red-400 px-5 py-3 rounded-2xl text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-zinc-400 text-sm mb-2">Nom d'utilisateur</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-2xl px-5 py-3 focus:outline-none focus:border-cyan-400 transition"
              placeholder="username"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block text-zinc-400 text-sm mb-2">Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-2xl px-5 py-3 focus:outline-none focus:border-cyan-400 transition"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-black font-semibold rounded-2xl py-3 transition"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <p className="text-zinc-600 text-xs text-center mt-8">
          Admin → <span className="text-zinc-500">/admin/dashboard</span> &nbsp;|&nbsp;
          Utilisateur → <span className="text-zinc-500">/user/dashboard</span>
        </p>
      </div>
    </div>
  );
};

export default Login;