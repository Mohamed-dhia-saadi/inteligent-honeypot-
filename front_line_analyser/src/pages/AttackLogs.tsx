// src/pages/AttackLogs.tsx
import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { apiFetch, apiDelete, apiPatch, apiPost } from '../utils/api';

interface Log {
  id: number;
  timestamp: string;
  attack_type: string;
  ip_address: string;
  country: string;
  city: string;
  username: string;
  password: string;
  confidence: string;
  http_method: string;
  path: string;
  org: string;
}

const AttackLogs: React.FC = () => {
  const [logs,    setLogs]    = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [search,  setSearch]  = useState('');
  const [filter,  setFilter]  = useState('');     // filtre attack_type
  const [showForm, setShowForm] = useState(false);
  const [editingLog, setEditingLog] = useState<Log | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [form, setForm] = useState({
    attack_type: '',
    ip_address: '',
    username: '',
    password: '',
    confidence: 'medium',
    http_method: '',
    path: '',
    country: '',
    city: '',
    org: '',
  });

  useEffect(() => { 
    // Check if user is admin
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const userData = JSON.parse(storedUser);
        setIsAdmin(userData.is_staff || userData.is_superuser || false);
      } catch (_) {}
    }
    fetchLogs(); 
  }, []);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiFetch('/api/admin/honeypot-logs/');
      setLogs(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError('Impossible de charger les logs d\'attaque.');
    } finally {
      setLoading(false);
    }
  };

  const openForm = (log?: Log) => {
    if (log) {
      setEditingLog(log);
      setForm({
        attack_type: log.attack_type || '',
        ip_address: log.ip_address || '',
        username: log.username || '',
        password: log.password || '',
        confidence: log.confidence || 'medium',
        http_method: log.http_method || '',
        path: log.path || '',
        country: log.country || '',
        city: log.city || '',
        org: log.org || '',
      });
    } else {
      setEditingLog(null);
      setForm({
        attack_type: '',
        ip_address: '',
        username: '',
        password: '',
        confidence: 'medium',
        http_method: '',
        path: '',
        country: '',
        city: '',
        org: '',
      });
    }
    setShowForm(true);
  };

  const closeForm = () => {
    setEditingLog(null);
    setShowForm(false);
  };

  const submitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      if (editingLog) {
        const data = await apiPatch(`/api/admin/honeypot-logs/${editingLog.id}/`, form);
        setLogs(prev => prev.map(l => l.id === editingLog.id ? data : l));
      } else {
        const data = await apiPost('/api/admin/honeypot-logs/add/', form);
        setLogs(prev => [data, ...prev]);
      }
      setShowForm(false);
      setEditingLog(null);
    } catch {
      alert('Erreur lors de l\'enregistrement du log.');
    }
  };

  const deleteLog = async (id: number) => {
    if (!window.confirm('Supprimer ce log d\'attaque ?')) return;
    try {
      await apiDelete(`/api/admin/honeypot-logs/${id}/delete/`);
      setLogs(prev => prev.filter(log => log.id !== id));
    } catch {
      alert('Erreur lors de la suppression.');
    }
  };

  const updateFormField = (field: string, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  // Types uniques pour le filtre
  const attackTypes = [...new Set(logs.map(l => l.attack_type).filter(Boolean))];

  const filtered = logs.filter(log => {
    const matchSearch =
      !search ||
      log.ip_address?.includes(search) ||
      log.attack_type?.toLowerCase().includes(search.toLowerCase()) ||
      log.country?.toLowerCase().includes(search.toLowerCase()) ||
      log.username?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = !filter || log.attack_type === filter;
    return matchSearch && matchFilter;
  });

  const confidenceColor = (val: string) => {
    if (val === 'high')   return 'bg-red-500/20 text-red-400';
    if (val === 'medium') return 'bg-yellow-500/20 text-yellow-400';
    return 'bg-blue-500/20 text-blue-400';
  };

  return (
    <Layout>
      <div className="space-y-6">

        {/* ── Header ── */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold text-white">Logs d'Attaques</h2>
          <div className="flex items-center gap-3 flex-wrap">
            {/* Recherche */}
            <input
              type="text"
              placeholder="Rechercher IP, type, pays..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-zinc-900 border border-zinc-700 text-white rounded-2xl px-4 py-2 text-sm focus:outline-none focus:border-cyan-400 w-64"
            />
            {isAdmin && (
              <button
                onClick={() => openForm()}
                className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-sm font-medium transition"
              >+ Ajouter</button>
            )}
            {/* Filtre type */}
            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
              className="bg-zinc-900 border border-zinc-700 text-white rounded-2xl px-4 py-2 text-sm focus:outline-none focus:border-cyan-400"
            >
              <option value="">Tous les types</option>
              {attackTypes.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            {/* Refresh */}
            <button
              onClick={fetchLogs}
              className="px-5 py-2 bg-cyan-400 hover:bg-cyan-300 text-black rounded-xl text-sm font-medium transition"
            >
              ↺ Rafraîchir
            </button>
          </div>
        </div>

        {showForm && (
          <div className="bg-zinc-900 rounded-3xl border border-zinc-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">
                {editingLog ? 'Modifier un log d\'attaque' : 'Ajouter un log d\'attaque'}
              </h3>
              <button onClick={closeForm} className="text-sm text-zinc-400 hover:text-white">
                Fermer
              </button>
            </div>
            <form onSubmit={submitForm} className="grid gap-4 lg:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Type d'attaque"
                value={form.attack_type}
                onChange={e => updateFormField('attack_type', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                required
                placeholder="Adresse IP"
                value={form.ip_address}
                onChange={e => updateFormField('ip_address', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                placeholder="Identifiant"
                value={form.username}
                onChange={e => updateFormField('username', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                placeholder="Mot de passe"
                value={form.password}
                onChange={e => updateFormField('password', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                placeholder="Path"
                value={form.path}
                onChange={e => updateFormField('path', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                placeholder="Méthode HTTP"
                value={form.http_method}
                onChange={e => updateFormField('http_method', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <select
                value={form.confidence}
                onChange={e => updateFormField('confidence', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="high">haute</option>
                <option value="medium">moyenne</option>
                <option value="low">faible</option>
              </select>
              <div className="grid lg:col-span-2 gap-4 lg:grid-cols-3">
                <input
                  type="text"
                  placeholder="Pays"
                  value={form.country}
                  onChange={e => updateFormField('country', e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
                />
                <input
                  type="text"
                  placeholder="Ville"
                  value={form.city}
                  onChange={e => updateFormField('city', e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
                />
                <input
                  type="text"
                  placeholder="Organisation"
                  value={form.org}
                  onChange={e => updateFormField('org', e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="lg:col-span-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-5 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-2xl text-sm transition"
                >Annuler</button>
                <button
                  type="submit"
                  className="px-5 py-3 bg-cyan-400 hover:bg-cyan-300 text-black rounded-2xl text-sm font-medium transition"
                >{editingLog ? 'Enregistrer' : 'Créer'}</button>
              </div>
            </form>
          </div>
        )}

        {/* ── Compteur ── */}
        <p className="text-zinc-500 text-sm">
          {filtered.length} résultat{filtered.length !== 1 ? 's' : ''}
          {filter || search ? ` (filtré sur ${logs.length} total)` : ''}
        </p>

        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-400 px-5 py-4 rounded-2xl text-sm">
            {error}
          </div>
        )}

        {/* ── Table ── */}
        <div className="bg-zinc-900 rounded-3xl border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-zinc-500 text-left border-b border-zinc-800 bg-zinc-950">
                  <th className="px-6 py-4">Date & Heure</th>
                  <th className="px-6 py-4">Type d'attaque</th>
                  <th className="px-6 py-4">Adresse IP</th>
                  <th className="px-6 py-4">Localisation</th>
                  <th className="px-6 py-4">Identifiants</th>
                  <th className="px-6 py-4">Méthode</th>
                  <th className="px-6 py-4">Confiance</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-16 text-zinc-500">
                      <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                      Chargement...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-16 text-zinc-500">
                      Aucun log trouvé
                    </td>
                  </tr>
                ) : (
                  filtered.map(log => (
                    <tr key={log.id} className="text-zinc-300 hover:bg-zinc-800/50 transition">
                      <td className="px-6 py-4 text-zinc-500 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('fr-FR')}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-400 text-xs font-medium whitespace-nowrap">
                          {log.attack_type}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-cyan-400 whitespace-nowrap">
                        {log.ip_address}
                      </td>
                      <td className="px-6 py-4 text-zinc-400 whitespace-nowrap">
                        {[log.country, log.city].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="px-6 py-4">
                        {log.username || log.password ? (
                          <span className="text-xs font-mono bg-zinc-800 px-3 py-1 rounded whitespace-nowrap">
                            {log.username || '—'} / {log.password || '—'}
                          </span>
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {log.http_method ? (
                          <span className="px-2 py-1 bg-zinc-800 text-zinc-300 rounded text-xs font-mono">
                            {log.http_method}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded text-xs font-medium ${confidenceColor(log.confidence)}`}>
                          {log.confidence || 'medium'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {isAdmin && (
                            <>
                              <button
                                onClick={() => openForm(log)}
                                className="px-3 py-1 rounded-xl text-xs font-medium bg-blue-600/20 text-blue-300 hover:bg-blue-600/40 transition"
                              >Modifier</button>
                              <button
                                onClick={() => deleteLog(log.id)}
                                className="px-3 py-1 rounded-xl text-xs font-medium bg-red-600/20 text-red-400 hover:bg-red-600/40 transition"
                              >🗑 Supprimer</button>
                            </>
                          )}
                          {!isAdmin && (
                            <span className="text-zinc-500 text-xs">Consulter seulement</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </Layout>
  );
};

export default AttackLogs;