import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import api from '../api/client';
import { Store, Eye, EyeOff } from 'lucide-react';
import { Toaster, toast } from 'sonner';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', storeName: '', country: 'egypt' });
  const login = useAuthStore(s => s.login);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        const { data } = await api.post('/auth/login', { email: form.email, password: form.password });
        login(data.token, data.user, data.tenant);
        navigate('/');
      } else {
        const { data } = await api.post('/auth/register', form);
        login(data.token, data.user, { slug: form.storeName?.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'store' });
        navigate('/');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'حدث خطأ');
    } finally {
      setLoading(false);
    }
  };

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const countries = [
    { value: 'egypt', label: 'مصر', currency: 'EGP' },
    { value: 'saudi', label: 'السعودية', currency: 'SAR' },
    { value: 'uae', label: 'الإمارات', currency: 'AED' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white flex items-center justify-center p-4" dir="rtl">
      <Toaster position="top-center" richColors />
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-indigo-100 text-indigo-600 px-4 py-2 rounded-full text-sm font-bold mb-4">
            <Store size={18} /> SaaS متعدد المتاجر
          </div>
          <h1 className="text-3xl font-bold text-gray-900">{isLogin ? 'تسجيل دخول' : 'إنشاء متجر جديد'}</h1>
          <p className="text-gray-500 mt-2">{isLogin ? 'سجل دخولك لإدارة متجرك' : 'أنشئ متجرك وابدأ البيع فوراً'}</p>
        </div>
        <form onSubmit={handleSubmit} className="card space-y-4">
          {!isLogin && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الاسم</label>
                <input className="input-field" placeholder="الاسم الكامل" value={form.name} onChange={e => update('name', e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">اسم المتجر</label>
                <input className="input-field" placeholder="اسم متجرك" value={form.storeName} onChange={e => update('storeName', e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الدولة</label>
                <select className="input-field" value={form.country} onChange={e => update('country', e.target.value)}>
                  {countries.map(c => <option key={c.value} value={c.value}>{c.label} - {c.currency}</option>)}
                </select>
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">البريد الإلكتروني</label>
            <input className="input-field" type="email" dir="ltr" placeholder="email@example.com" value={form.email} onChange={e => update('email', e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">كلمة المرور</label>
            <div className="relative">
              <input className="input-field pl-10" type={showPassword ? 'text' : 'password'} dir="ltr" placeholder="••••••••" value={form.password} onChange={e => update('password', e.target.value)} required />
              <button type="button" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" onClick={() => setShowPassword(s => !s)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base" style={{ backgroundColor: '#6366f1' }}>
            {loading ? '...جاري' : (isLogin ? 'تسجيل دخول' : 'إنشاء المتجر')}
          </button>
        </form>
        <p className="text-center mt-6 text-sm text-gray-500">
          {isLogin ? 'ليس لديك متجر؟' : 'لديك حساب بالفعل؟'}
          <button className="mr-1 font-medium text-indigo-600 hover:underline" onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? 'إنشاء متجر جديد' : 'تسجيل دخول'}
          </button>
        </p>
        <div className="mt-6 p-4 bg-indigo-50 rounded-xl text-sm text-gray-600">
          <p className="font-bold text-indigo-700 mb-1">حسابات تجريبية:</p>
          <p>admin@fashion-store.com / 123456</p>
          <p>admin@electronics-store.com / 123456</p>
          <p>admin@gifts-store.com / 123456</p>
        </div>
      </div>
    </div>
  );
}
