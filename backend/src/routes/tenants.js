import { Router } from 'express';
import { getDbSync } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const db = getDbSync();
  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.tenantId);
  delete tenant.paymob_api_key;
  delete tenant.paymob_integration_id;
  delete tenant.paymob_iframe_id;
  delete tenant.moyasar_api_key;
  delete tenant.moyasar_publishable_key;
  delete tenant.tap_api_key;
  delete tenant.tap_publishable_key;
  res.json(tenant);
});

router.put('/', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const db = getDbSync();
  const { name, logo, primary_color, accent_color, country, currency } = req.body;
  db.run('UPDATE tenants SET name=COALESCE(?,name), logo=COALESCE(?,logo), primary_color=COALESCE(?,primary_color), accent_color=COALESCE(?,accent_color), country=COALESCE(?,country), currency=COALESCE(?,currency), updated_at=datetime(\'now\') WHERE id=?',
    [name || null, logo || null, primary_color || null, accent_color || null, country || null, currency || null, req.tenantId]);
  const tenant = db.prepare('SELECT * FROM tenants WHERE id = ?').get(req.tenantId);
  res.json(tenant);
});

router.get('/payment-config', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const db = getDbSync();
  const tenant = db.prepare('SELECT country, currency, paymob_api_key, paymob_integration_id, paymob_iframe_id, moyasar_api_key, moyasar_publishable_key, tap_api_key, tap_publishable_key FROM tenants WHERE id = ?').get(req.tenantId);
  res.json(tenant);
});

router.put('/payment-config', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const db = getDbSync();
  const { paymob_api_key, paymob_integration_id, paymob_iframe_id, moyasar_api_key, moyasar_publishable_key, tap_api_key, tap_publishable_key } = req.body;
  db.run('UPDATE tenants SET paymob_api_key=COALESCE(?,paymob_api_key), paymob_integration_id=COALESCE(?,paymob_integration_id), paymob_iframe_id=COALESCE(?,paymob_iframe_id), moyasar_api_key=COALESCE(?,moyasar_api_key), moyasar_publishable_key=COALESCE(?,moyasar_publishable_key), tap_api_key=COALESCE(?,tap_api_key), tap_publishable_key=COALESCE(?,tap_publishable_key), updated_at=datetime(\'now\') WHERE id=?',
    [paymob_api_key || null, paymob_integration_id || null, paymob_iframe_id || null, moyasar_api_key || null, moyasar_publishable_key || null, tap_api_key || null, tap_publishable_key || null, req.tenantId]);
  res.json({ message: 'Payment configuration updated' });
});

export default router;
