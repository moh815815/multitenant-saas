import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuthStore } from '../store/auth';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { Plus, Pencil, Trash2, Search, Tag } from 'lucide-react';
import { Toaster, toast } from 'sonner';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState(null);
  const [catModal, setCatModal] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const tenant = useAuthStore(s => s.tenant);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get('/products', { params: { search, category: filter || undefined } }),
      api.get('/products/categories')
    ]).then(([p, c]) => { setProducts(p.data); setCategories(c.data); }).catch(e => toast.error('فشل تحميل المنتجات')).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter, search]);

  const deleteProduct = async () => {
    try { await api.delete('/products/' + deleteModal.id); toast.success('تم حذف المنتج'); setDeleteModal(null); load(); } catch { toast.error('فشل الحذف'); }
  };

  const addCategory = async () => {
    if (!newCat.trim()) return;
    try { await api.post('/products/categories', { name: newCat }); setNewCat(''); setCatModal(false); load(); toast.success('تمت الإضافة'); } catch { toast.error('فشل الإضافة'); }
  };

  const columns = [
    { key: 'name', label: 'المنتج', render: (v, r) => <div><p className="font-medium">{v}</p>{r.category_name && <p className="text-xs text-gray-400">{r.category_name}</p>}</div> },
    { key: 'price', label: 'السعر', render: v => <span className="font-medium">{v?.toLocaleString()} {tenant?.currency}</span> },
    { key: 'compare_price', label: 'قبل', render: v => v ? <span className="text-gray-400 line-through">{v?.toLocaleString()}</span> : '-' },
    { key: 'stock', label: 'المخزون', render: (v, r) => <span className={v === 0 ? 'text-red-500 font-bold' : v <= 5 ? 'text-yellow-500 font-bold' : ''}>{v}</span> },
    { key: 'is_active', label: 'حالة', render: v => <span className={`badge ${v ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{v ? 'نشط' : 'غير نشط'}</span> },
    { key: 'actions', label: '', render: (_, r) => <div className="flex gap-2" onClick={e => e.stopPropagation()}><button className="p-1.5 hover:bg-gray-100 rounded" onClick={() => navigate('/products/' + r.id + '/edit')}><Pencil size={15} className="text-gray-500" /></button><button className="p-1.5 hover:bg-red-50 rounded" onClick={() => setDeleteModal(r)}><Trash2 size={15} className="text-red-400" /></button></div> },
  ];

  return (
    <div dir="rtl">
      <Toaster position="top-center" richColors />
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">المنتجات</h1>
        <div className="flex gap-2">
          <button onClick={() => setCatModal(true)} className="btn-secondary text-sm flex items-center gap-1"><Tag size={16} />تصنيفات</button>
          <button onClick={() => navigate('/products/new')} className="btn-primary flex items-center gap-1"><Plus size={18} />إضافة منتج</button>
        </div>
      </div>

      <div className="flex gap-4 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input-field pr-10" placeholder="بحث عن منتج..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-field max-w-[150px]" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">كل التصنيفات</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 rounded-full" style={{ borderColor: '#6366f120', borderTopColor: '#6366f1' }} /></div>
      ) : (
        <DataTable columns={columns} data={products} onRowClick={r => navigate('/products/' + r.id + '/edit')} pageSize={15} searchable={false} />
      )}

      <Modal open={!!deleteModal} onClose={() => setDeleteModal(null)} title="حذف المنتج" size="sm">
        <p className="text-gray-600 mb-6">هل أنت متأكد من حذف <strong>{deleteModal?.name}</strong>؟</p>
        <div className="flex gap-3">
          <button onClick={() => setDeleteModal(null)} className="btn-secondary flex-1">إلغاء</button>
          <button onClick={deleteProduct} className="btn-danger flex-1">حذف</button>
        </div>
      </Modal>

      <Modal open={catModal} onClose={() => setCatModal(false)} title="إدارة التصنيفات">
        <div className="space-y-4">
          <div className="flex gap-2">
            <input className="input-field flex-1" placeholder="اسم التصنيف" value={newCat} onChange={e => setNewCat(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCategory()} />
            <button onClick={addCategory} className="btn-primary">إضافة</button>
          </div>
          <div className="space-y-1 max-h-60 overflow-auto">
            {categories.map(c => <div key={c.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"><span>{c.name}</span></div>)}
            {categories.length === 0 && <p className="text-gray-400 text-center py-4">لا توجد تصنيفات</p>}
          </div>
        </div>
      </Modal>
    </div>
  );
}
