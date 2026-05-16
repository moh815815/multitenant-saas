import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuthStore } from '../store/auth';
import StatsCard from '../components/StatsCard';
import { Package, ShoppingCart, DollarSign, AlertTriangle, Clock, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Toaster, toast } from 'sonner';

const COLORS = { pending: '#f59e0b', paid: '#10b981', cancelled: '#ef4444', refunded: '#8b5cf6' };
const STATUS_LABELS = { pending: 'قيد الانتظار', paid: 'مدفوع', cancelled: 'ملغي', refunded: 'مسترجع' };

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const tenant = useAuthStore(s => s.tenant);
  const navigate = useNavigate();
  const primary = tenant?.primary_color || '#6366f1';
  const accent = tenant?.accent_color || '#10b981';

  useEffect(() => {
    api.get('/dashboard/stats').then(r => setStats(r.data)).catch(e => toast.error('فشل تحميل البيانات')).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 rounded-full" style={{ borderColor: primary + '20', borderTopColor: primary }} /></div>;
  if (!stats) return <p className="text-gray-500 text-center py-12">لا توجد بيانات بعد</p>;

  const pieData = (stats.ordersByStatus || []).map(s => ({ name: STATUS_LABELS[s.status] || s.status, value: s.count, color: COLORS[s.status] || '#999' }));

  return (
    <div dir="rtl">
      <Toaster position="top-center" richColors />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">مرحباً بك في {tenant?.name}</h1>
          <p className="text-gray-500">نظرة عامة على أداء متجرك</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/products/new')} className="btn-primary">+ إضافة منتج</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatsCard title="المنتجات النشطة" value={stats.productCount} icon={Package} color={primary} />
        <StatsCard title="إجمالي الطلبات" value={stats.totalOrders} icon={ShoppingCart} color="#f59e0b" />
        <StatsCard title="المبيعات المدفوعة" value={stats.paidRevenue} icon={DollarSign} color={accent} prefix={tenant?.currency === 'EGP' ? 'EGP ' : tenant?.currency === 'SAR' ? 'SAR ' : 'AED '} />
        <StatsCard title="قيد الانتظار" value={stats.pendingOrders} icon={Clock} color="#f59e0b" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <div className="card lg:col-span-2">
          <h3 className="font-bold text-gray-900 mb-4">الإيرادات الشهرية</h3>
          {stats.revenueByMonth?.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={stats.revenueByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill={primary} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-gray-400 text-center py-12">لا توجد إيرادات بعد</p>}
        </div>
        <div className="card">
          <h3 className="font-bold text-gray-900 mb-4">حالة الطلبات</h3>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
                    {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {pieData.map(d => <div key={d.name} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />{d.name}</span><span className="font-bold">{d.value}</span></div>)}
              </div>
            </>
          ) : <p className="text-gray-400 text-center py-12">لا توجد طلبات</p>}
        </div>
      </div>

      <div className="card">
        <h3 className="font-bold text-gray-900 mb-4">آخر الطلبات</h3>
        {stats.recentOrders?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-gray-500"><th className="text-right py-3 px-4">العميل</th><th className="text-right py-3 px-4">المبلغ</th><th className="text-right py-3 px-4">الحالة</th><th className="text-right py-3 px-4">التاريخ</th></tr></thead>
              <tbody>
                {stats.recentOrders.map(o => (
                  <tr key={o.id} className="border-b last:border-0 hover:bg-gray-50 cursor-pointer" onClick={() => navigate('/orders/' + o.id)}>
                    <td className="py-3 px-4">{o.customer_name || 'عميل'}</td>
                    <td className="py-3 px-4 font-medium">{o.total?.toLocaleString()} {tenant?.currency}</td>
                    <td className="py-3 px-4"><span className={STATUS_LABELS[o.status] ? `badge-${o.status}` : 'badge-pending'}>{STATUS_LABELS[o.status] || o.status}</span></td>
                    <td className="py-3 px-4 text-gray-500">{new Date(o.created_at).toLocaleDateString('ar-EG')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-gray-400 text-center py-8">لا توجد طلبات حديثة</p>}
      </div>
    </div>
  );
}
