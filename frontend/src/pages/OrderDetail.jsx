import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuthStore } from '../store/auth';
import { Toaster, toast } from 'sonner';
import { ArrowRight, Printer, Trash2 } from 'lucide-react';

const STATUS_MAP = { pending: 'قيد الانتظار', paid: 'مدفوع', cancelled: 'ملغي', refunded: 'مسترجع' };
const STATUS_ACTIONS = { pending: ['paid', 'cancelled'], paid: ['refunded'], cancelled: [], refunded: [] };

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const tenant = useAuthStore(s => s.tenant);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => { api.get('/orders/' + id).then(r => setOrder(r.data)).catch(() => { toast.error('الطلب غير موجود'); navigate('/orders'); }).finally(() => setLoading(false)); };

  useEffect(() => { load(); }, [id]);

  const updateStatus = async (status) => {
    try { await api.put('/orders/' + id + '/status', { status }); toast.success('تم تحديث الحالة'); load(); } catch { toast.error('فشل التحديث'); }
  };

  const deleteOrder = async () => {
    try { await api.delete('/orders/' + id); toast.success('تم حذف الطلب'); navigate('/orders'); } catch { toast.error('فشل الحذف'); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 rounded-full" style={{ borderColor: '#6366f120', borderTopColor: '#6366f1' }} /></div>;
  if (!order) return null;

  return (
    <div dir="rtl">
      <Toaster position="top-center" richColors />
      <button onClick={() => navigate('/orders')} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 mb-6"><ArrowRight size={18} />العودة للطلبات</button>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">طلب #{order.id.slice(0, 8)}</h1>
          <p className="text-gray-500">{new Date(order.created_at).toLocaleString('ar-EG')}</p>
        </div>
        <div className="flex gap-2">
          <span className={`badge-${order.status} text-sm px-3 py-1`}>{STATUS_MAP[order.status]}</span>
          <button onClick={deleteOrder} className="btn-danger text-sm flex items-center gap-1"><Trash2 size={15} />حذف</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h3 className="font-bold mb-4">المنتجات</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b text-gray-500"><th className="text-right py-3">المنتج</th><th className="text-right py-3">الكمية</th><th className="text-right py-3">السعر</th><th className="text-right py-3">الإجمالي</th></tr></thead>
                <tbody>
                  {order.items?.map(item => (
                    <tr key={item.id} className="border-b last:border-0"><td className="py-3">{item.product_name}</td><td className="py-3">{item.quantity}</td><td className="py-3">{item.unit_price?.toLocaleString()} {tenant?.currency}</td><td className="py-3 font-medium">{item.total?.toLocaleString()} {tenant?.currency}</td></tr>
                  ))}
                </tbody>
                <tfoot><tr className="font-bold text-lg"><td colSpan="3" className="py-3 text-left">الإجمالي</td><td className="py-3">{order.total?.toLocaleString()} {tenant?.currency}</td></tr></tfoot>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <h3 className="font-bold mb-3">معلومات العميل</h3>
            <div className="space-y-2 text-sm">
              <p><span className="text-gray-500">الاسم: </span>{order.customer_name || '—'}</p>
              <p><span className="text-gray-500">الجوال: </span>{order.customer_phone || '—'}</p>
              <p><span className="text-gray-500">البريد: </span>{order.customer_email || '—'}</p>
            </div>
          </div>

          <div className="card">
            <h3 className="font-bold mb-3">تحديث الحالة</h3>
            <div className="space-y-2">
              {STATUS_ACTIONS[order.status]?.map(s => (
                <button key={s} onClick={() => updateStatus(s)} className={`w-full py-2 rounded-lg text-sm font-medium ${s === 'paid' ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-700 hover:bg-red-200'}`}>
                  تحويل إلى: {STATUS_MAP[s]}
                </button>
              ))}
              {STATUS_ACTIONS[order.status]?.length === 0 && <p className="text-sm text-gray-400 text-center py-2">لا توجد إجراءات متاحة</p>}
            </div>
          </div>

          {order.notes && <div className="card"><h3 className="font-bold mb-2">ملاحظات</h3><p className="text-sm text-gray-600">{order.notes}</p></div>}
        </div>
      </div>
    </div>
  );
}
