import { getDbSync } from '../config/db.js';

export function resolveTenant(req, res, next) {
  try {
    const db = getDbSync();
    let slug = req.headers['x-tenant-slug'];

    if (!slug && req.headers.host) {
      const host = req.headers.host.split(':')[0];
      const parts = host.split('.');
      if (parts.length >= 2) slug = parts[0];
    }

    if (!slug && req.query.tenant) slug = req.query.tenant;

    if (!slug) {
      return res.status(400).json({ error: 'Tenant identifier required' });
    }

    const tenant = db.prepare('SELECT * FROM tenants WHERE slug = ?').get(slug);
    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    req.tenant = tenant;
    req.tenantId = tenant.id;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Database not ready' });
  }
}
