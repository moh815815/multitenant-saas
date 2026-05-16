import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuthStore } from '../store/auth';
import DataTable from '../components/DataTable';
import { Toaster, toast } from 'sonner';

const STATUS_MAP = { pending: 'قيد الانتظار', paid: 'مدفوع', cancelled: 'ملغي', refunded: 'مسترجع' };

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();
  const tenant = useAuthStore(s => s.tenant);

  useEffect(() => {
    setLoading(true);
    api.get('/orders', { params: { status: statusFilter || undefined } })
      .then(r => setOrders(r.data))
      .catch(() => toast.error('فشل تحميل الطلبات'))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  const columns = [
    { key: 'id', label: 'رقم الطلب', render: v => <span className="font-mono text-xs">#{v.slice(0, 8)}</span> },
    { key: 'customer_name', label: 'العميل', render: v => v || '—' },
    { key: 'customer_phone', label: 'الجوال', render: v => v || '—' },
    { key: 'total', label: 'المبلغ', render: v => <span className="font-bold">{v?.toLocaleString()} {tenant?.currency}</span> },
    { key: 'status', label: 'الحالة', render: v => <span className={`badge-${v}`}>{STATUS_MAP[v] || v}</span> },
    { key: 'payment_method', label: 'وسيلة الدفع', render: v => v || '—' },
    { key: 'created_at', label: 'التاريخ', render: v => new Date(v).toLocaleDateString('ar-EG') },
  ];

  return (
    <div dir="rtl">
      <Toaster position="top-center" richColors />
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">الطلبات</h1>
        <select className="input-field max-w-[180px]" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">كل الحالات</option>
          <option value="pending">قيد الانتظار</option>
          <option value="paid">مدفوع</option>
          <option value="cancelled">ملغي</option>
          <option value="refunded">مسترجع</option>
        </select>
      </div>
      {loading ? (
        <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 rounded-full" style={{ borderColor: '#6366f120', borderTopColor: '#6366f1' }} /></div>
      ) : (
        <DataTable columns={columns} data={orders} onRowClick={r => navigate('/orders/' + r.id)} pageSize={15} />
      )}
    </div>
  );
}
