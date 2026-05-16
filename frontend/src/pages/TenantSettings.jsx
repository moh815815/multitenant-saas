import { useState, useEffect } from 'react';
import api from '../api/client';
import { useAuthStore } from '../store/auth';
import { Toaster, toast } from 'sonner';
import { Save, Palette, Globe, Store } from 'lucide-react';

export default function TenantSettings() {
  const { tenant, updateTenant, user } = useAuthStore();
  const [form, setForm] = useState({ name: '', logo: '', primary_color: '#6366f1', accent_color: '#10b981', country: 'egypt', currency: 'EGP' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/tenant').then(r => {
      const t = r.data;
      setForm({ name: t.name || '', logo: t.logo || '', primary_color: t.primary_color || '#6366f1', accent_color: t.accent_color || '#10b981', country: t.country || 'egypt', currency: t.currency || 'EGP' });
    }).catch(() => toast.error('فشل تحميل الإعدادات'));
  }, []);

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/tenant', form);
      updateTenant(data);
      toast.success('تم حفظ الإعدادات');
    } catch { toast.error('فشل الحفظ'); }
    finally { setSaving(false); }
  };

  const countries = [
    { value: 'egypt', label: 'مصر', currency: 'EGP' },
    { value: 'saudi', label: 'السعودية', currency: 'SAR' },
    { value: 'uae', label: 'الإمارات', currency: 'AED' },
  ];

  return (
    <div dir="rtl">
      <Toaster position="top-center" richColors />
      <h1 className="text-2xl font-bold mb-6">إعدادات المتجر</h1>

      <div className="space-y-6 max-w-2xl">
        <div className="card">
          <div className="flex items-center gap-2 mb-4"><Store size={20} className="text-indigo-500" /><h3 className="font-bold">معلومات المتجر</h3></div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">اسم المتجر</label>
              <input className="input-field" value={form.name} onChange={e => update('name', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">رابط الشعار (URL)</label>
              <input className="input-field" placeholder="https://example.com/logo.png" value={form.logo} onChange={e => update('logo', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-4"><Palette size={20} className="text-purple-500" /><h3 className="font-bold">الألوان والعلامة التجارية</h3></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">اللون الأساسي</label>
              <div className="flex gap-2">
                <input type="color" className="w-10 h-10 rounded-lg cursor-pointer border" value={form.primary_color} onChange={e => update('primary_color', e.target.value)} />
                <input className="input-field" value={form.primary_color} onChange={e => update('primary_color', e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">اللون الثانوي</label>
              <div className="flex gap-2">
                <input type="color" className="w-10 h-10 rounded-lg cursor-pointer border" value={form.accent_color} onChange={e => update('accent_color', e.target.value)} />
                <input className="input-field" value={form.accent_color} onChange={e => update('accent_color', e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-4"><Globe size={20} className="text-green-500" /><h3 className="font-bold">الموقع والعملة</h3></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">الدولة</label>
              <select className="input-field" value={form.country} onChange={e => { const c = countries.find(c => c.value === e.target.value); update('country', e.target.value); if (c) update('currency', c.currency); }}>
                {countries.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">العملة</label>
              <input className="input-field" value={form.currency} readOnly />
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="font-bold mb-3">معاينة الألوان</h3>
          <div className="flex gap-3">
            <div className="px-6 py-3 rounded-lg text-white font-bold text-sm" style={{ backgroundColor: form.primary_color }}>الزر الأساسي</div>
            <div className="px-6 py-3 rounded-lg text-white font-bold text-sm" style={{ backgroundColor: form.accent_color }}>الزر الثانوي</div>
          </div>
        </div>

        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2"><Save size={18} />{saving ? '...جاري الحفظ' : 'حفظ الإعدادات'}</button>
      </div>
    </div>
  );
}
