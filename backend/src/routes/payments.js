import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { getDbSync } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { createPaymentIntent } from '../payments/index.js';

const router = Router();

router.post('/create-intent', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const { order_id, gateway } = req.body;
  if (!order_id || !gateway) return res.status(400).json({ error: 'Order ID and gateway required' });

  const db = getDbSync();
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND tenant_id = ?').get(order_id, req.tenantId);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.tenantId);
  const result = createPaymentIntent(gateway, order, tenant);
  if (result.error) return res.status(400).json({ error: result.error });

  const paymentId = uuid();
  db.run('INSERT INTO payments (id, tenant_id, order_id, gateway, gateway_transaction_id, amount, currency, status, metadata) VALUES (?,?,?,?,?,?,?,?,?)',
    [paymentId, req.tenantId, order_id, gateway, result.transaction_id || null, order.total, tenant.currency, 'pending', JSON.stringify(result)]);

  db.run('UPDATE orders SET payment_gateway = ?, payment_id = ?, updated_at = datetime(\'now\') WHERE id = ?', [gateway, paymentId, order_id]);

  res.json({ paymentId, ...result });
});

router.get('/history', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  res.json(getDbSync().prepare('SELECT * FROM payments WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 50').all(req.tenantId));
});

router.post('/webhook/:gateway', (req, res) => {
  const { gateway } = req.params;
  const db = getDbSync();
  let transactionId = null;
  let status = 'failed';

  try {
    if (gateway === 'paymob') {
      const obj = req.body.obj || req.body;
      transactionId = obj.id?.toString();
      status = obj.success === true || obj.is_success === true || obj.status === 'success' ? 'success' : 'failed';
      if (obj.order) {
        const orderId = typeof obj.order === 'object' ? obj.order.id : obj.order;
        const order = db.prepare('SELECT id, tenant_id FROM orders WHERE id = ?').get(orderId?.toString());
        if (order) db.run('UPDATE orders SET status = ?, updated_at = datetime(\'now\') WHERE id = ?', [status === 'success' ? 'paid' : 'cancelled', order.id]);
      }
    } else if (gateway === 'moyasar') {
      transactionId = req.body.id;
      status = req.body.status === 'paid' ? 'success' : 'failed';
    } else if (gateway === 'tap') {
      transactionId = req.body.id;
      status = req.body.status === 'CAPTURED' || req.body.status === 'SUCCESS' ? 'success' : 'failed';
    }

    if (transactionId) {
      db.run('UPDATE payments SET status = ? WHERE gateway_transaction_id = ?', [status, transactionId]);
    }
  } catch (err) {
    console.error('Webhook error:', err.message);
  }

  res.json({ received: true });
});

export default router;
