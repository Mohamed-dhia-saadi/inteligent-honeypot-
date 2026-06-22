// src/pages/Users.tsx
import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { apiFetch, apiDelete, apiPatch, apiPost } from '../utils/api';

interface DjangoUser {
  id: number;
  username: string;
  email: string;
  is_staff: boolean;
  is_superuser: boolean;
  date_joined: string;
  last_login: string | null;
}

const Users: React.FC = () => {
  const [users,   setUsers]   = useState<DjangoUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [search,  setSearch]  = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<DjangoUser | null>(null);
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    is_staff: false,
    is_superuser: false,
    is_active: true,
  });

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/api/admin/users/');
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      setError('Impossible de charger les utilisateurs.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number, username: string) => {
    if (!window.confirm(`Supprimer l'utilisateur "${username}" ?`)) return;
    try {
      await apiDelete(`/api/admin/users/${id}/delete/`);
      setUsers(prev => prev.filter(u => u.id !== id));
    } catch {
      alert('Erreur lors de la suppression.');
    }
  };

  const handleEdit = (user: DjangoUser) => {
    setEditingUser(user);
    setForm({
      username: user.username,
      email: user.email || '',
      password: '',
      is_staff: user.is_staff,
      is_superuser: user.is_superuser,
      is_active: true,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setEditingUser(null);
    setForm({
      username: '',
      email: '',
      password: '',
      is_staff: false,
      is_superuser: false,
      is_active: true,
    });
    setShowForm(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      if (editingUser) {
        const data = await apiPatch(`/api/admin/users/${editingUser.id}/`, {
          username: form.username,
          email: form.email,
          password: form.password || undefined,
          is_staff: form.is_staff,
          is_superuser: form.is_superuser,
          is_active: form.is_active,
        });
        setUsers(prev => prev.map(u => u.id === editingUser.id ? data : u));
      } else {
        const data = await apiPost('/api/admin/users/add/', {
          username: form.username,
          email: form.email,
          password: form.password,
          is_staff: form.is_staff,
          is_superuser: form.is_superuser,
          is_active: form.is_active,
        });
        setUsers(prev => [data, ...prev]);
      }
      resetForm();
    } catch (err) {
      alert('Erreur lors de l\'enregistrement de l\'utilisateur.');
    }
  };

  const updateFormField = (field: string, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const filtered = users.filter(u =>
    !search ||
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const roleLabel = (u: DjangoUser) => {
    if (u.is_superuser) return { label: 'Super Admin', cls: 'bg-purple-500/20 text-purple-400' };
    if (u.is_staff)     return { label: 'Admin',       cls: 'bg-blue-500/20 text-blue-400'   };
    return                     { label: 'Utilisateur', cls: 'bg-zinc-700 text-zinc-400'       };
  };

  return (
    <Layout>
      <div className="space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold text-white">Utilisateurs</h2>
          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="text"
              placeholder="Rechercher username, email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-zinc-900 border border-zinc-700 text-white rounded-2xl px-4 py-2 text-sm focus:outline-none focus:border-cyan-400 w-64"
            />
            <button onClick={() => setShowForm(true)}
              className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-sm font-medium transition">
              + Ajouter
            </button>
            <button onClick={fetchUsers}
              className="px-5 py-2 bg-cyan-400 hover:bg-cyan-300 text-black rounded-xl text-sm font-medium transition">
              ↺ Rafraîchir
            </button>
          </div>
        </div>

        {showForm && (
          <div className="bg-zinc-900 rounded-3xl border border-zinc-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">
                {editingUser ? 'Modifier un utilisateur' : 'Créer un utilisateur'}
              </h3>
              <button
                onClick={resetForm}
                className="text-sm text-zinc-400 hover:text-white"
              >Annuler</button>
            </div>
            <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Nom d'utilisateur"
                value={form.username}
                onChange={e => updateFormField('username', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={e => updateFormField('email', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="password"
                placeholder="Mot de passe"
                value={form.password}
                onChange={e => updateFormField('password', e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400"
              />
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-zinc-300">
                  <input
                    type="checkbox"
                    checked={form.is_staff}
                    onChange={e => updateFormField('is_staff', e.target.checked)}
                  />
                  Admin
                </label>
                <label className="flex items-center gap-2 text-sm text-zinc-300">
                  <input
                    type="checkbox"
                    checked={form.is_superuser}
                    onChange={e => updateFormField('is_superuser', e.target.checked)}
                  />
                  Super Admin
                </label>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-sm text-zinc-300">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={e => updateFormField('is_active', e.target.checked)}
                  />
                  Actif
                </label>
              </div>
              <div className="md:col-span-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-2xl text-sm transition"
                >Annuler</button>
                <button
                  type="submit"
                  className="px-5 py-3 bg-cyan-400 hover:bg-cyan-300 text-black rounded-2xl text-sm font-medium transition"
                >{editingUser ? 'Enregistrer' : 'Créer'}</button>
              </div>
            </form>
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800">
            <p className="text-zinc-500 text-xs mb-1">Total</p>
            <p className="text-3xl font-bold text-white">{users.length}</p>
          </div>
          <div className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800">
            <p className="text-zinc-500 text-xs mb-1">Admins</p>
            <p className="text-3xl font-bold text-blue-400">
              {users.filter(u => u.is_staff || u.is_superuser).length}
            </p>
          </div>
          <div className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800">
            <p className="text-zinc-500 text-xs mb-1">Utilisateurs</p>
            <p className="text-3xl font-bold text-zinc-300">
              {users.filter(u => !u.is_staff && !u.is_superuser).length}
            </p>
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
                  <th className="px-6 py-4">Utilisateur</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Rôle</th>
                  <th className="px-6 py-4">Inscrit le</th>
                  <th className="px-6 py-4">Dernière connexion</th>
                  <th className="px-6 py-4">Action</th>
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
                    Aucun utilisateur trouvé
                  </td></tr>
                ) : filtered.map(u => {
                  const { label, cls } = roleLabel(u);
                  return (
                    <tr key={u.id} className="text-zinc-300 hover:bg-zinc-800/50 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-cyan-400/20 text-cyan-400 flex items-center justify-center text-sm font-bold">
                            {u.username[0]?.toUpperCase()}
                          </div>
                          <span className="font-medium">{u.username}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-zinc-400">{u.email || '—'}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${cls}`}>
                          {label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-zinc-500">
                        {u.date_joined ? new Date(u.date_joined).toLocaleDateString('fr-FR') : '—'}
                      </td>
                      <td className="px-6 py-4 text-zinc-500">
                        {u.last_login ? new Date(u.last_login).toLocaleString('fr-FR') : 'Jamais'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEdit(u)}
                            className="px-3 py-1 rounded-xl text-xs font-medium bg-blue-600/20 text-blue-300 hover:bg-blue-600/40 transition"
                          >Modifier</button>
                          <button
                            onClick={() => handleDelete(u.id, u.username)}
                            className="px-3 py-1 rounded-xl text-xs font-medium bg-red-600/20 text-red-400 hover:bg-red-600/40 transition"
                          >🗑 Supprimer</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </Layout>
  );
};

export default Users;