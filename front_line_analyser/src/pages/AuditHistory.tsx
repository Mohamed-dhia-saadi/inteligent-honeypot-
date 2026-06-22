import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { apiFetch } from '../utils/api';

const AuditHistory: React.FC = () => {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { fetchEvents(); }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiFetch('/api/admin/crud-events/');
      setEvents(Array.isArray(data) ? data : []);
    } catch {
      setError('Impossible de charger l\'historique de modifications.');
    } finally {
      setLoading(false);
    }
  };

  const filtered = events.filter(event => {
    const query = search.toLowerCase();
    return !query || Object.values(event).some(value =>
      String(value).toLowerCase().includes(query)
    );
  });

  const columns = events.length > 0 ? Object.keys(events[0]) : [];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h2 className="text-2xl font-bold text-white">Historique des opérations</h2>
          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Rechercher dans l\'historique..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-zinc-900 border border-zinc-700 text-white rounded-2xl px-4 py-2 text-sm focus:outline-none focus:border-cyan-400 w-64"
            />
            <button onClick={fetchEvents}
              className="px-5 py-2 bg-cyan-400 hover:bg-cyan-300 text-black rounded-xl text-sm font-medium transition">
              ↺ Rafraîchir
            </button>
          </div>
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
                  {columns.map(column => (
                    <th key={column} className="px-4 py-3">{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {loading ? (
                  <tr><td colSpan={columns.length || 1} className="text-center py-16 text-zinc-500">
                    <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                    Chargement...
                  </td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={columns.length || 1} className="text-center py-16 text-zinc-500">
                    Aucun événement trouvé
                  </td></tr>
                ) : (
                  filtered.map((event, index) => (
                    <tr key={event.id || index} className="text-zinc-300 hover:bg-zinc-800/50 transition">
                      {columns.map(column => (
                        <td key={column} className="px-4 py-3 align-top text-zinc-300 whitespace-pre-wrap break-words max-w-xs">
                          {String(event[column] ?? '—')}
                        </td>
                      ))}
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

export default AuditHistory;
