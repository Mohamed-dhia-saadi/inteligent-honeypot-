// src/pages/LoginEvents.tsx
import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { apiFetch } from '../utils/api';

interface LoginEvent {
  id: number;
  event_type: string;
  object_id: string;
  object_repr: string;
  user: number | null;
  datetime: string;
  remote_ip: string | null;
}

const LoginEvents: React.FC = () => {
  const [events,  setEvents]  = useState<LoginEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => { fetchEvents(); }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/api/admin/login-events/');
      setEvents(Array.isArray(data) ? data : []);
    } catch {
      setError('Impossible de charger les événements de connexion.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">Événements de Connexion</h2>
          <button onClick={fetchEvents}
            className="px-5 py-2 bg-cyan-400 hover:bg-cyan-300 text-black rounded-xl text-sm font-medium transition">
            ↺ Rafraîchir
          </button>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-400 px-5 py-4 rounded-2xl text-sm">
            {error}
          </div>
        )}

        <div className="bg-zinc-900 rounded-3xl border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-zinc-500 text-left border-b border-zinc-800 bg-zinc-950">
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">IP Source</th>
                  <th className="px-6 py-4">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {loading ? (
                  <tr><td colSpan={4} className="text-center py-16 text-zinc-500">
                    <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                    Chargement...
                  </td></tr>
                ) : events.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-16 text-zinc-500">
                    Aucun événement enregistré
                  </td></tr>
                ) : events.map((e: any) => (
                  <tr key={e.id} className="text-zinc-300 hover:bg-zinc-800/50">
                    <td className="px-6 py-4 text-zinc-500">
                      {new Date(e.timestamp || e.datetime).toLocaleString('fr-FR')}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs">
                        {e.attack_type || e.event_type || '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-cyan-400">
                      {e.ip_address || e.remote_ip || '—'}
                    </td>
                    <td className="px-6 py-4 text-zinc-400">
                      {e.username || e.object_repr || '—'}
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

export default LoginEvents;