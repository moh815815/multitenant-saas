import { useState, useEffect } from 'react';
import api from '../api/client';
import { useAuthStore } from '../store/auth';
import { Toaster, toast } from 'sonner';
import { Save, CreditCard, ExternalLink } from 'lucide-react';

const GATEWAYS = {
  paymob: {
    name: 'Paymob - مصر',
    flag: '🇪🇬',
    countries: ['egypt'],
    fields: [
      { key: 'paymob_api_key', label: 'API Key', type: 'password' },
      { key: 'paymob_integration_id', label: 'Integration ID', type: 'text' },
      { key: 'paymob_iframe_id', label: 'Iframe ID', type: 'text' },
    ],
    docs: 'https://docs.paymob.com/',
  },
  moyasar: {
    name: 'Moyasar - السعودية',
    flag: '🇸🇦',
    countries: ['saudi'],
    fields: [
      { key: 'moyasar_api_key', label: 'Secret API Key', type: 'password' },
      { key: 'moyasar_publishable_key', label: 'Publishable Key', type: 'text' },
    ],
    docs: 'https://moyasar.com/docs/',
  },
  tap: {
    name: 'Tap - الإمارات والخليج',
    flag: '🇦🇪',
    countries: ['uae'],
    fields: [
      { key: 'tap_api_key', label: 'Secret API Key', type: 'password' },
      { key: 'tap_publishable_key', label: 'Publishable Key', type: 'text' },
    ],
    docs: 'https://www.tap.com/docs/',
  },
};

export default function PaymentSettings() {
  const tenant = useAuthStore(s => s.tenant);
  const updateTenant = useAuthStore(s => s.updateTenant);
  const [config, setConfig] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/tenant/payment-config').then(r => {
      const c = {};
      Object.values(GATEWAYS).forEach(g => g.fields.forEach(f => { c[f.key] = r.data[f.key] || ''; }));
      setConfig(c);
    }).catch(() => toast.error('فشل تحميل الإعدادات')).finally(() => setLoading(false));
  }, []);

  const update = (key, val) => setConfig(f => ({ ...f, [key]: val }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/tenant/payment-config', config);
      toast.success('تم حفظ إعدادات الدفع');
    } catch { toast.error('فشل الحفظ'); }
    finally { setSaving(false); }
  };

  const payments = tenant?.country ? [
    { gateway: 'paymob', label: 'Paymob - مصر', desc: 'بوابة الدفع المصرية', color: '#22c55e' },
    { gateway: 'moyasar', label: 'Moyasar - السعودية', desc: 'بوابة الدفع السعودية', color: '#f59e0b' },
    { gateway: 'tap', label: 'Tap - الخليج', desc: 'بوابة الدفع للخليج', color: '#3b82f6' },
  ] : [];

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 rounded-full" style={{ borderColor: '#6366f120', borderTopColor: '#6366f1' }} /></div>;

  const countryName = { egypt: 'مصر', saudi: 'السعودية', uae: 'الإمارات' };

  return (
    <div dir="rtl">
      <Toaster position="top-center" richColors />
      <h1 className="text-2xl font-bold mb-6">إعدادات الدفع</h1>

      <div className="card mb-6">
        <div className="flex items-center gap-2 mb-2">
          <CreditCard size={20} className="text-indigo-500" />
          <span className="font-bold">الدولة المحددة: {countryName[tenant?.country] || tenant?.country}</span>
        </div>
        <p className="text-sm text-gray-500">سيتم تفعيل بوابات الدفع المتوافقة مع بلدك تلقائياً</p>
      </div>

      {payments.map(({ gateway: gKey, label, desc, color }) => {
        const gw = GATEWAYS[gKey];
        if (!gw) return null;
        return (
          <div key={gKey} className="card mb-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold" style={{ backgroundColor: color }}>{gw.flag}</div>
              <div><h3 className="font-bold">{label}</h3><p className="text-sm text-gray-500">{desc}</p></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {gw.fields.map(f => (
                <div key={f.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>
                  <input className="input-field" type={f.type} placeholder={f.label} value={config[f.key] || ''} onChange={e => update(f.key, e.target.value)} />
                </div>
              ))}
            </div>
            <a href={gw.docs} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline mt-3">
              <ExternalLink size={14} />توثيق البوابة
            </a>
          </div>
        );
      })}

      <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2"><Save size={18} />{saving ? '...جاري الحفظ' : 'حفظ الإعدادات'}</button>
    </div>
  );
}
