// src/components/DataTable.tsx
import React from 'react';

interface Column {
  key: string;
  label: string;
  render?: (value: any, row: any) => React.ReactNode;
}

interface DataTableProps {
  title: string;
  columns: Column[];
  data: any[];
  loading?: boolean;
}

const DataTable: React.FC<DataTableProps> = ({ title, columns, data, loading = false }) => {
  if (loading) {
    return (
      <div className="bg-zinc-900 rounded-3xl border border-zinc-800 overflow-hidden">
        <div className="px-8 py-5 border-b border-zinc-800">
          <h3 className="text-lg font-semibold text-white">{title}</h3>
        </div>
        <div className="p-12 text-center">
          <div className="inline-block animate-spin h-8 w-8 border-4 border-cyan-400 border-t-transparent rounded-full mb-4"></div>
          <p className="text-zinc-400">Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 rounded-3xl border border-zinc-800 overflow-hidden">
      <div className="px-8 py-5 border-b border-zinc-800">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full min-w-full">
          <thead className="bg-zinc-950/80 sticky top-0">
            <tr>
              {columns.map((col) => (
                <th 
                  key={col.key} 
                  className="px-8 py-4 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {data.length === 0 ? (
              <tr>
                <td 
                  colSpan={columns.length} 
                  className="px-8 py-16 text-center text-zinc-500"
                >
                  Aucune donnée disponible
                </td>
              </tr>
            ) : (
              data.map((row, idx) => (
                <tr key={idx} className="hover:bg-zinc-800/50 transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className="px-8 py-4 text-sm text-zinc-300 whitespace-nowrap">
                      {col.render 
                        ? col.render(row[col.key], row) 
                        : (row[col.key] ?? '-')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataTable;