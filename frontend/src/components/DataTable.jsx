import { useState } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';

export default function DataTable({ columns, data, onRowClick, pageSize = 10, searchable = true }) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');

  const filtered = data.filter(row =>
    columns.some(col => String(row[col.key] || '').includes(search))
  );
  const pages = Math.ceil(filtered.length / pageSize);
  const rows = filtered.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className="card">
      {searchable && (
        <div className="mb-4 relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input-field pr-10" placeholder="بحث..." value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-gray-500">
              {columns.map(col => <th key={col.key} className="text-right py-3 px-4 font-medium">{col.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.id || i} className={`border-b last:border-0 hover:bg-gray-50 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`} onClick={() => onRowClick?.(row)}>
                {columns.map(col => (
                  <td key={col.key} className="py-3 px-4">{col.render ? col.render(row[col.key], row) : row[col.key]}</td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={columns.length} className="py-8 text-center text-gray-400">لا توجد بيانات</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button className="p-1 hover:bg-gray-100 rounded disabled:opacity-30" disabled={page === 0} onClick={() => setPage(p => p - 1)}><ChevronRight size={18} /></button>
          <span className="text-sm text-gray-500">{page + 1} / {pages}</span>
          <button className="p-1 hover:bg-gray-100 rounded disabled:opacity-30" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)}><ChevronLeft size={18} /></button>
        </div>
      )}
    </div>
  );
}
