import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api/client';
import { useAuthStore } from '../store/auth';
import { Toaster, toast } from 'sonner';
import { Save, ArrowRight } from 'lucide-react';

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const tenant = useAuthStore(s => s.tenant);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', price: '', compare_price: '', sku: '', stock: '0', category_id: '', is_active: true });

  useEffect(() => {
    api.get('/products/categories').then(r => setCategories(r.data)).catch(() => {});
    if (isEdit) {
      api.get('/products/' + id).then(r => {
        const p = r.data;
        setForm({ name: p.name, description: p.description || '', price: String(p.price), compare_price: p.compare_price ? String(p.compare_price) : '', sku: p.sku || '', stock: String(p.stock), category_id: p.category_id || '', is_active: !!p.is_active });
      }).catch(() => { toast.error('المنتج غير موجود'); navigate('/products'); });
    }
  }, [id]);

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.price) { toast.error('اسم المنتج والسعر مطلوبان'); return; }
    setSaving(true);
    try {
      const payload = { ...form, price: Number(form.price), compare_price: form.compare_price ? Number(form.compare_price) : null, stock: Number(form.stock) };
      if (isEdit) { await api.put('/products/' + id, payload); toast.success('تم تحديث المنتج'); } else { await api.post('/products', payload); toast.success('تم إنشاء المنتج'); }
      navigate('/products');
    } catch (err) { toast.error(err.response?.data?.error || 'حدث خطأ'); }
    finally { setSaving(false); }
  };

  return (
    <div dir="rtl">
      <Toaster position="top-center" richColors />
      <button onClick={() => navigate('/products')} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 mb-6"><ArrowRight size={18} />العودة للمنتجات</button>
      <h1 className="text-2xl font-bold mb-6">{isEdit ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h1>
      <form onSubmit={handleSubmit} className="card max-w-2xl space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">اسم المنتج *</label>
            <input className="input-field" placeholder="اسم المنتج" value={form.name} onChange={e => update('name', e.target.value)} required />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">الوصف</label>
            <textarea className="input-field h-24 resize-none" placeholder="وصف المنتج" value={form.description} onChange={e => update('description', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">السعر *</label>
            <input className="input-field" type="number" step="0.01" min="0" placeholder="0.00" value={form.price} onChange={e => update('price', e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">السعر قبل الخصم</label>
            <input className="input-field" type="number" step="0.01" min="0" placeholder="0.00" value={form.compare_price} onChange={e => update('compare_price', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">رمز المنتج (SKU)</label>
            <input className="input-field" placeholder="SKU-001" value={form.sku} onChange={e => update('sku', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">المخزون</label>
            <input className="input-field" type="number" min="0" value={form.stock} onChange={e => update('stock', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">التصنيف</label>
            <select className="input-field" value={form.category_id} onChange={e => update('category_id', e.target.value)}>
              <option value="">بدون تصنيف</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-3 pt-6">
            <input type="checkbox" id="is_active" checked={form.is_active} onChange={e => update('is_active', e.target.checked)} className="w-4 h-4 rounded border-gray-300" style={{ accentColor: tenant?.primary_color }} />
            <label htmlFor="is_active" className="text-sm text-gray-700">منتج نشط</label>
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2"><Save size={18} />{saving ? '...جاري الحفظ' : 'حفظ'}</button>
          <button type="button" onClick={() => navigate('/products')} className="btn-secondary">إلغاء</button>
        </div>
      </form>
    </div>
  );
}
