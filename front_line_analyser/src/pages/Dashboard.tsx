// src/pages/Dashboard.tsx
import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { apiFetch } from '../utils/api';
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Title,
} from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend, Title);

const chartColors = [
  'rgba(34, 211, 238, 0.85)',
  'rgba(14, 165, 233, 0.85)',
  'rgba(20, 184, 166, 0.85)',
  'rgba(96, 165, 250, 0.85)',
  'rgba(249, 115, 22, 0.85)',
  'rgba(251, 113, 133, 0.85)',
];

const getPercent = (count: number, total: number) => Math.round((count / total) * 100);

const ipBarValuePlugin = {
  id: 'ipBarValuePlugin',
  afterDatasetsDraw(chart: any) {
    const { ctx, data } = chart;
    chart.getDatasetMeta(0).data.forEach((bar: any, index: number) => {
      const value = data.datasets[0].data[index];
      ctx.save();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 12px Inter, ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(value), bar.x, bar.y - 6);
      ctx.restore();
    });
  },
};

const Dashboard: React.FC = () => {
  const [stats,   setStats]   = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      // Les deux rôles ont accès à ces endpoints
      const [logsData, blockedData] = await Promise.all([
        apiFetch('/api/admin/honeypot-logs/'),
        apiFetch('/api/admin/blocked-ips/'),
      ]);

      const logs    = Array.isArray(logsData)    ? logsData    : [];
      const blocked = Array.isArray(blockedData) ? blockedData : [];

      // Comptage par IP
      const ipCount: Record<string, number> = {};
      logs.forEach((l: any) => {
        ipCount[l.ip_address] = (ipCount[l.ip_address] || 0) + 1;
      });
      const topIPs = Object.entries(ipCount)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5);

      // Comptage par type
      const attackCount: Record<string, number> = {};
      logs.forEach((l: any) => {
        attackCount[l.attack_type] = (attackCount[l.attack_type] || 0) + 1;
      });

      // Attaques aujourd'hui
      const today = new Date().toDateString();
      const attacksToday = logs.filter((l: any) =>
        new Date(l.timestamp).toDateString() === today
      ).length;

      setStats({
        totalAttacks:    logs.length,
        blockedIPs:      blocked.filter((b: any) => b.is_blocked).length,
        uniqueCountries: new Set(logs.map((l: any) => l.country).filter(Boolean)).size,
        attacksToday,
        failedLogins: logs.filter((l: any) =>
          l.attack_type?.toLowerCase().includes('brute') ||
          l.attack_type?.toLowerCase().includes('login') ||
          l.attack_type?.toLowerCase().includes('ssh')
        ).length,
        topAttackTypes:  attackCount,
        topDangerousIPs: topIPs,
      });
    } catch (err: any) {
      console.error('Erreur Dashboard:', err);
      setError('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <Layout>
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-zinc-400">Chargement du tableau de bord...</p>
        </div>
      </div>
    </Layout>
  );

  const attackTypeEntries = Object.entries(stats?.topAttackTypes || {}) as [string, number][];
  attackTypeEntries.sort(([, a], [, b]) => b - a);
  const slicedAttackTypeEntries = attackTypeEntries.slice(0, 6);
  const totalAttacks = Math.max(stats?.totalAttacks || 1, 1);
  const donutLabels = slicedAttackTypeEntries.map(([type]) => type);
  const donutCounts = slicedAttackTypeEntries.map(([, count]) => count);
  const donutLegend = slicedAttackTypeEntries.map(([type, count]) => ({
    type,
    count,
    percentage: getPercent(count, totalAttacks),
  }));
  const topIpEntries = (stats?.topDangerousIPs || []) as [string, number][];
  const ipLabels = topIpEntries.map(([ip]) => ip);
  const ipCounts = topIpEntries.map(([, count]) => count);
  const maxIpCount = Math.max(...ipCounts, 1);

  const donutData = {
    labels: donutLabels,
    datasets: [
      {
        data: donutCounts,
        backgroundColor: chartColors.slice(0, donutLabels.length),
        borderColor: 'rgba(148, 163, 184, 0.15)',
        borderWidth: 2,
        hoverOffset: 10,
      },
    ],
  };

  const donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const value = context.parsed;
            const percent = getPercent(value, totalAttacks);
            return `${context.label}: ${value} (${percent}%)`;
          },
        },
      },
    },
    cutout: '70%',
  };

  const barData = {
    labels: ipLabels,
    datasets: [
      {
        label: 'Attaques',
        data: ipCounts,
        backgroundColor: chartColors.slice(0, ipLabels.length).map((color) => `${color.slice(0, -4)}0.65)`),
        borderColor: chartColors.slice(0, ipLabels.length),
        borderWidth: 1,
        borderRadius: 12,
        borderSkipped: false,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context: any) => `${context.parsed.y} attaques`,
        },
      },
    },
    scales: {
      x: {
        ticks: {
          color: '#94a3b8',
          font: { size: 12 },
          maxRotation: 0,
          minRotation: 0,
        },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        ticks: {
          color: '#94a3b8',
          font: { size: 12 },
          stepSize: Math.ceil(maxIpCount / 4) || 1,
        },
        grid: { color: 'rgba(148, 163, 184, 0.12)' },
      },
    },
    layout: { padding: 10 },
  };

  return (
    <Layout>
      <div className="space-y-8">

        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-400 px-6 py-4 rounded-2xl">
            {error}
          </div>
        )}

        {/* ── Stat cards ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Total Attaques"    value={stats?.totalAttacks    || 0} sub="Toutes les attaques"    color="text-cyan-400"   icon="⚠️" />
          <StatCard title="IPs Bloquées"      value={stats?.blockedIPs      || 0} sub="Adresses bloquées"      color="text-red-400"    icon="🚫" />
          <StatCard title="Pays Uniques"      value={stats?.uniqueCountries || 0} sub="Sources d'attaque"      color="text-yellow-400" icon="🌍" />
          <StatCard title="Attaques Aujourd'hui" value={stats?.attacksToday || 0} sub="Depuis minuit"          color="text-orange-400" icon="📅" />
        </div>

        {/* ── Charts row ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Types d'attaques */}
          <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800">
            <h3 className="text-lg font-semibold text-white mb-5">Types d'attaques</h3>
            {donutLabels.length > 0 ? (
              <div className="grid gap-6 lg:grid-cols-[1fr_auto] items-start">
                <div className="h-72">
                  <Pie data={donutData} options={donutOptions} />
                </div>

                <div className="space-y-3">
                  {donutLegend.map((item, index) => (
                    <div key={item.type} className="flex items-center gap-3">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: chartColors[index] }}
                      />
                      <div>
                        <p className="text-sm text-zinc-200 font-medium">{item.type}</p>
                        <p className="text-xs text-zinc-500">
                          {item.count} attaques · {item.percentage}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-zinc-500 text-center py-10">Aucune donnée disponible</p>
            )}
          </div>

          {/* Top IPs */}
          <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800">
            <h3 className="text-lg font-semibold text-white mb-5">IPs les plus actives</h3>
            {topIpEntries.length > 0 ? (
              <div className="h-72">
                <Bar data={barData} options={barOptions} plugins={[ipBarValuePlugin]} />
              </div>
            ) : (
              <p className="text-zinc-500 text-center py-10">Aucune donnée disponible</p>
            )}
          </div>
        </div>

      </div>
    </Layout>
  );
};

const StatCard = ({ title, value, sub, color, icon }: any) => (
  <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800 hover:border-zinc-700 transition">
    <div className="text-2xl mb-3">{icon}</div>
    <div className="text-4xl font-bold text-white mb-1">{value}</div>
    <div className="text-zinc-500 text-xs mb-1">{title}</div>
    <div className={`text-sm font-medium ${color}`}>{sub}</div>
  </div>
);

export default Dashboard;