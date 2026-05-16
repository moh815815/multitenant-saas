import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { getDbSync } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const db = getDbSync();
  const { status, search } = req.query;
  let sql = 'SELECT * FROM orders WHERE tenant_id = ?';
  const params = [req.tenantId];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (search) { sql += ' AND (customer_name LIKE ? OR customer_phone LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

router.post('/', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const { customer_name, customer_phone, customer_email, items, notes, payment_method } = req.body;
  if (!items || !items.length) return res.status(400).json({ error: 'Order must have items' });

  const db = getDbSync();
  const orderId = uuid();
  let total = 0;
  const orderItems = items.map(item => {
    const product = db.prepare('SELECT name, price FROM products WHERE id = ? AND tenant_id = ?').get(item.product_id, req.tenantId);
    const pname = product ? product.name : item.product_name;
    const pprice = product ? product.price : item.unit_price;
    const qty = item.quantity || 1;
    const lineTotal = pprice * qty;
    total += lineTotal;
    return { id: uuid(), product_id: item.product_id, product_name: pname, quantity: qty, unit_price: pprice, total: lineTotal };
  });

  db.run('INSERT INTO orders (id, tenant_id, customer_name, customer_phone, customer_email, total, notes, payment_method) VALUES (?,?,?,?,?,?,?,?)',
    [orderId, req.tenantId, customer_name || null, customer_phone || null, customer_email || null, total, notes || null, payment_method || null]);

  for (const item of orderItems) {
    db.run('INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price, total) VALUES (?,?,?,?,?,?,?)',
      [item.id, orderId, item.product_id, item.product_name, item.quantity, item.unit_price, item.total]);
  }

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  order.items = orderItems;
  res.status(201).json(order);
});

router.get('/:id', requireAuth, (req, res) => {
  const db = getDbSync();
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND tenant_id = ?').get(req.params.id, req.tenantId);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json(order);
});

router.put('/:id/status', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const { status } = req.body;
  if (!['pending', 'paid', 'cancelled', 'refunded'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const db = getDbSync();
  const existing = db.prepare('SELECT id FROM orders WHERE id = ? AND tenant_id = ?').get(req.params.id, req.tenantId);
  if (!existing) return res.status(404).json({ error: 'Order not found' });
  db.run('UPDATE orders SET status = ?, updated_at = datetime(\'now\') WHERE id = ?', [status, req.params.id]);
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json(order);
});

router.delete('/:id', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const existing = getDbSync().prepare('SELECT id FROM orders WHERE id = ? AND tenant_id = ?').get(req.params.id, req.tenantId);
  if (!existing) return res.status(404).json({ error: 'Order not found' });
  getDbSync().run('DELETE FROM orders WHERE id = ?', [req.params.id]);
  res.json({ message: 'Order deleted' });
});

export default router;
