import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import Notifications from './Notifications';
import { Store, LayoutDashboard, Package, ShoppingCart, CreditCard, Settings, LogOut, Menu, FileText, Hammer, Building2, Gavel } from 'lucide-react';

const navItems = [
  { path: '/', label: 'لوحة التحكم', icon: LayoutDashboard, end: true },
  { path: '/requests', label: 'سوق الطلبات', icon: FileText },
  { path: '/my-bids', label: 'عروضي', icon: Gavel },
  { path: '/merchant-profile', label: 'ملف التاجر', icon: Building2 },
  { path: '/products', label: 'المنتجات', icon: Package },
  { path: '/orders', label: 'الطلبات', icon: ShoppingCart },
  { path: '/payments', label: 'المدفوعات', icon: CreditCard },
  { path: '/settings', label: 'الإعدادات', icon: Settings },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { user, tenant, logout } = useAuthStore();
  const navigate = useNavigate();
  const primary = tenant?.primary_color || '#6366f1';
  const accent = tenant?.accent_color || '#10b981';

  return (
    <div className="min-h-screen bg-gray-50 flex" dir="rtl" style={{ '--primary': primary, '--accent': accent }}>
      <div className={`fixed inset-0 bg-black/30 z-30 lg:hidden ${open ? 'block' : 'hidden'}`} onClick={() => setOpen(false)} />
      <aside className={`fixed top-0 right-0 h-full w-64 bg-white shadow-lg z-40 transform transition-transform lg:translate-x-0 lg:static lg:z-auto ${open ? 'translate-x-0' : 'translate-x-64'}`}>
        <div className="h-16 flex items-center justify-center border-b" style={{ borderColor: primary + '20' }}>
          <Hammer className="ml-2" size={24} style={{ color: primary }} />
          <span className="font-bold text-lg">{tenant?.name || 'السوق'}</span>
        </div>
        <nav className="p-4 space-y-1">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} end={item.end}
              className={({ isActive }) => `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-colors ${isActive ? 'text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
              style={({ isActive }) => isActive ? { backgroundColor: primary } : {}}
              onClick={() => setOpen(false)}>
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-0 w-full p-4 border-t">
          <button onClick={() => { logout(); navigate('/login'); }} className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 rounded-lg w-full transition-colors">
            <LogOut size={18} /><span>تسجيل خروج</span>
          </button>
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-6 sticky top-0 z-20">
          <button onClick={() => setOpen(true)} className="lg:hidden p-2 hover:bg-gray-100 rounded-lg">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-4">
            <Notifications />
            <span className="text-sm text-gray-500">{user?.name}</span>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ backgroundColor: primary }}>
              {user?.name?.charAt(0) || '?'}
            </div>
          </div>
        </header>
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
