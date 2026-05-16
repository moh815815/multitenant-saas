import { Router } from 'express';
import { getDbSync } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/stats', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const db = getDbSync();
  const tid = req.tenantId;

  const productCount = db.prepare('SELECT COUNT(*) as count FROM products WHERE tenant_id = ? AND is_active = 1').get(tid).count;
  const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE tenant_id = ?').get(tid).count;
  const pendingOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE tenant_id = ? AND status = ?').get(tid, 'pending').count;
  const paidOrders = db.prepare('SELECT COUNT(*) as count FROM orders WHERE tenant_id = ? AND status = ?').get(tid, 'paid').count;
  const paidRevenue = db.prepare('SELECT COALESCE(SUM(total),0) as total FROM orders WHERE tenant_id = ? AND status = ?').get(tid, 'paid').total;
  const totalRevenue = db.prepare('SELECT COALESCE(SUM(total),0) as total FROM orders WHERE tenant_id = ?').get(tid).total;
  const lowStock = db.prepare('SELECT COUNT(*) as count FROM products WHERE tenant_id = ? AND stock > 0 AND stock <= 5').get(tid).count;
  const outOfStock = db.prepare('SELECT COUNT(*) as count FROM products WHERE tenant_id = ? AND stock = 0 AND is_active = 1').get(tid).count;
  const recentOrders = db.prepare('SELECT id, customer_name, total, status, created_at FROM orders WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 10').all(tid);

  const revenueByMonth = db.prepare(`SELECT strftime('%Y-%m', created_at) as month, COUNT(*) as orders, COALESCE(SUM(total),0) as revenue FROM orders WHERE tenant_id = ? AND status = 'paid' AND created_at >= date('now', '-12 months') GROUP BY month ORDER BY month`).all(tid);

  const ordersByStatus = db.prepare('SELECT status, COUNT(*) as count FROM orders WHERE tenant_id = ? GROUP BY status').all(tid);

  res.json({ productCount, totalOrders, pendingOrders, paidOrders, paidRevenue, totalRevenue, lowStock, outOfStock, recentOrders, revenueByMonth, ordersByStatus });
});

export default router;
