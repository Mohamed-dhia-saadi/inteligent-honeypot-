// src/pages/Groups.tsx
import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { apiFetch } from '../utils/api';

interface Group {
  id: number;
  name: string;
  permissions: number[];
}

const Groups: React.FC = () => {
  const [groups,  setGroups]  = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => { fetchGroups(); }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/api/admin/groups/');
      setGroups(Array.isArray(data) ? data : []);
    } catch {
      // Si l'endpoint n'existe pas encore, on affiche un état vide propre
      setGroups([]);
      setError('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">

        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">Groupes</h2>
          <button onClick={fetchGroups}
            className="px-5 py-2 bg-cyan-400 hover:bg-cyan-300 text-black rounded-xl text-sm font-medium transition">
            ↺ Rafraîchir
          </button>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-400 px-5 py-4 rounded-2xl text-sm">
            {error}
          </div>
        )}

        {/* Summary */}
        <div className="bg-zinc-900 rounded-2xl p-5 border border-zinc-800 inline-block">
          <p className="text-zinc-500 text-xs mb-1">Total groupes</p>
          <p className="text-3xl font-bold text-white">{groups.length}</p>
        </div>

        {/* Grid of groups */}
        {loading ? (
          <div className="text-center py-16">
            <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-zinc-500">Chargement...</p>
          </div>
        ) : groups.length === 0 ? (
          <div className="bg-zinc-900 rounded-3xl border border-zinc-800 p-16 text-center">
            <p className="text-5xl mb-4">👥</p>
            <p className="text-zinc-400 text-lg font-medium">Aucun groupe configuré</p>
            <p className="text-zinc-600 text-sm mt-2">
              Créez des groupes depuis l'interface d'administration Django
            </p>
            <a
              href="http://192.168.1.166:8000/admin/auth/group/add/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-6 px-6 py-3 bg-cyan-400 hover:bg-cyan-300 text-black rounded-2xl text-sm font-medium transition"
            >
              Ouvrir Django Admin →
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map(group => (
              <div key={group.id} className="bg-zinc-900 rounded-2xl p-6 border border-zinc-800 hover:border-zinc-700 transition">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-400/10 text-cyan-400 flex items-center justify-center text-lg">
                    👥
                  </div>
                  <div>
                    <p className="text-white font-semibold">{group.name}</p>
                    <p className="text-zinc-500 text-xs">{group.permissions?.length || 0} permissions</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Groups;