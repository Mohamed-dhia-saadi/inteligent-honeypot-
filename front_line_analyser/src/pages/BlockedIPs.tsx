// src/pages/BlockedIPs.tsx
import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { apiFetch, apiDelete, apiPatch, apiPost } from '../utils/api';

interface BlockedIP {
  ip_address: string;
  is_blocked: boolean;
  blocked_by: string;
  reason: string;
  timestamp: string;
  notes: string;
}

const BlockedIPs: React.FC = () => {
  const [ips,     setIps]     = useState<BlockedIP[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [search,  setSearch]  = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingIp, setEditingIp] = useState<BlockedIP | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [form, setForm] = useState({
    ip_address: '',
    is_blocked: true,
    blocked_by: '',
    reason: '',
    notes: '',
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
    fetchIPs(); 
  }, []);

  const fetchIPs = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/api/admin/blocked-ips/');
      setIps(Array.isArray(data) ? data : []);
    } catch {
      setError('Impossible de charger les IPs bloquées.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (ip: BlockedIP) => {
    try {
      await apiPatch(`/api/admin/blocked-ips/${ip.ip_address}/`, {
        is_blocked: !ip.is_blocked,
      });
      setIps(prev => prev.map(i =>
        i.ip_address === ip.ip_address ? { ...i, is_blocked: !i.is_blocked } : i
      ));
    } catch {
      alert('Erreur lors de la mise à jour.');
    }
  };

  const handleDelete = async (ip: string) => {
    if (!window.confirm(`Supprimer ${ip} ?`)) return;
    try {
      await apiDelete(`/api/admin/blocked-ips/${ip}/delete/`);
      setIps(prev => prev.filter(i => i.ip_address !== ip));
    } catch {
      alert('Erreur lors de la suppression.');
    }
  };

  const openForm = (ip?: BlockedIP) => {
    if (ip) {
      setEditingIp(ip);
      setForm({
        ip_address: ip.ip_address,
        is_blocked: ip.is_blocked,
        blocked_by: ip.blocked_by,
        reason: ip.reason,
        notes: ip.notes,
      });
    } else {
      setEditingIp(null);
      setForm({
        ip_address: '',
        is_blocked: true,
        blocked_by: '',
        reason: '',
        notes: '',
      });
    }
    setShowForm(true);
  };

  const closeForm = () => {
    setEditingIp(null);
    setShowForm(false);
    setForm({
      ip_address: '',
      is_blocked: true,
      blocked_by: '',
      reason: '',
      notes: '',
    });
  };

  const submitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      if (editingIp) {
        const data = await apiPatch(`/api/admin/blocked-ips/${editingIp.ip_address}/`, {
          is_blocked: form.is_blocked,
          blocked_by: form.blocked_by,
          reason: form.reason,
          notes: form.notes,
        });
        setIps(prev => prev.map(i => i.ip_address === editingIp.ip_address ? data : i));
      } else {
        const data = await apiPost('/api/admin/blocked-ips/add/', form);
        setIps(prev => [data, ...prev]);
      }
      closeForm();
    } catch {
      alert('Erreur lors de l\'enregistrement.');
    }
  };

  const updateFormField = (field: string, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const filtered = ips.filter(ip =>
    !search ||
    ip.ip_address?.includes(search) ||
    ip.reason?.toLowerCase().includes(search.toLowerCase()) ||
    ip.blocked_by?.toLowerCase().includes(search.toLowerCase())
  );

  const blockedCount   = ips.filter(i => i.is_blocked).length;
  const unblockedCount = ips.filter(i => !i.is_blocked).length;

  return (
    <Layout>
      <div className="space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold text-white">IPs Bloquées</h2>
          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="text"
              placeholder="Rechercher IP, raison..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-zinc-900 border border-zinc-700 text-white rounded-2xl px-4 py-2 text-sm focus:outline-none focus:border-cyan-400 w-64"
            />
            {isAdmin && (
              <button onClick={() => openForm()}
                className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-sm font-medium transition">
                + Ajouter
              </button>
            )}
            <button onClick={fetchIPs}
              className="px-5 py-2 bg-cyan-400 hover:bg-cyan-300 text-black rounded-xl text-sm font-medium transition">
              ↺ Rafraîchir
            </button>
          </div>
        </div>
        {showForm && (
          <div className="bg-zinc-900 rounded-3xl border border-zinc-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">
                {editingIp ? 'Modifier IP bloquée' : 'Ajouter une IP bloquée'}
              </h3>
              <button onClick={closeForm} className="text-sm text-zinc-400 hover:text-white">
                Annuler
              </button>
            </div>
            <form onSubmit={submitForm} className="grid gap-4 md:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Adresse IP"
                disabled={!!editingIp}
                value={form.ip_address}
                onChange={e => updateFormField('ip_address', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                placeholder="Bloqué par"
                value={form.blocked_by}
                onChange={e => updateFormField('blocked_by', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                placeholder="Raison"
                value={form.reason}
                onChange={e => updateFormField('reason', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <textarea
                placeholder="Notes"
                value={form.notes}
                onChange={e => updateFormField('notes', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400 min-h-[120px] md:col-span-2"
              />
              <div className="flex items-center gap-3 md:col-span-2">
                <label className="flex items-center gap-2 text-sm text-zinc-300">
                  <input
                    type="checkbox"
                    checked={form.is_blocked}
                    onChange={e => updateFormField('is_blocked', e.target.checked)}
                  />
                  Bloqué
                </label>
              </div>
              <div className="md:col-span-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-5 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-2xl text-sm transition"
                >Annuler</button>
                <button
                  type="submit"
                  className="px-5 py-3 bg-cyan-400 hover:bg-cyan-300 text-black rounded-2xl text-sm font-medium transition"
                >{editingIp ? 'Enregistrer' : 'Créer'}</button>
              </div>
            </form>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800">
            <p className="text-zinc-500 text-xs mb-1">Total</p>
            <p className="text-3xl font-bold text-white">{ips.length}</p>
          </div>
          <div className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800">
            <p className="text-zinc-500 text-xs mb-1">Bloquées</p>
            <p className="text-3xl font-bold text-red-400">{blockedCount}</p>
          </div>
          <div className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800">
            <p className="text-zinc-500 text-xs mb-1">Autorisées</p>
            <p className="text-3xl font-bold text-green-400">{unblockedCount}</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-400 px-5 py-4 rounded-2xl text-sm">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-zinc-900 rounded-3xl border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-zinc-500 text-left border-b border-zinc-800 bg-zinc-950">
                  <th className="px-6 py-4">Adresse IP</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4">Bloqué par</th>
                  <th className="px-6 py-4">Raison</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {loading ? (
                  <tr><td colSpan={6} className="text-center py-16 text-zinc-500">
                    <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                    Chargement...
                  </td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-16 text-zinc-500">
                    Aucune IP trouvée
                  </td></tr>
                ) : filtered.map(ip => (
                  <tr key={ip.ip_address} className="text-zinc-300 hover:bg-zinc-800/50 transition">
                    <td className="px-6 py-4 font-mono text-cyan-400">{ip.ip_address}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        ip.is_blocked
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-green-500/20 text-green-400'
                      }`}>
                        {ip.is_blocked ? '🔒 Bloqué' : '✓ Autorisé'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-zinc-400">{ip.blocked_by || '—'}</td>
                    <td className="px-6 py-4 text-zinc-400 max-w-xs truncate">{ip.reason || '—'}</td>
                    <td className="px-6 py-4 text-zinc-500 whitespace-nowrap">
                      {ip.timestamp ? new Date(ip.timestamp).toLocaleString('fr-FR') : '—'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {isAdmin ? (
                          <>
                            <button
                              onClick={() => handleToggle(ip)}
                              className={`px-3 py-1 rounded-xl text-xs font-medium transition ${
                                ip.is_blocked
                                  ? 'bg-green-600/20 text-green-400 hover:bg-green-600/40'
                                  : 'bg-red-600/20 text-red-400 hover:bg-red-600/40'
                              }`}
                            >
                              {ip.is_blocked ? 'Débloquer' : 'Bloquer'}
                            </button>
                            <button
                              onClick={() => openForm(ip)}
                              className="px-3 py-1 rounded-xl text-xs font-medium bg-blue-600/20 text-blue-300 hover:bg-blue-600/40 transition"
                            >Modifier</button>
                            <button
                              onClick={() => handleDelete(ip.ip_address)}
                              className="px-3 py-1 rounded-xl text-xs font-medium bg-zinc-800 text-zinc-400 hover:bg-zinc-700 transition"
                            >
                              🗑
                            </button>
                          </>
                        ) : (
                          <span className="text-zinc-500 text-xs">Consulter seulement</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </Layout>
  );
};

export default BlockedIPs;