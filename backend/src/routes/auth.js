import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';
import { getDbSync } from '../config/db.js';
import { requireAuth, JWT_SECRET } from '../middleware/auth.js';

const router = Router();

router.post('/register', (req, res) => {
  const { name, email, password, storeName, country } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password required' });
  }

  const db = getDbSync();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const tenantId = uuid();
  const baseSlug = (storeName || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const slug = baseSlug + '-' + Date.now().toString(36);
  const userId = uuid();
  const hashed = bcrypt.hashSync(password, 10);

  const tc = { egypt: 'EGP', saudi: 'SAR', uae: 'AED' };
  const currency = tc[country] || 'EGP';

  db.run('INSERT INTO tenants (id, name, slug, country, currency) VALUES (?, ?, ?, ?, ?)', [tenantId, storeName || `${name}'s Store`, slug, country || 'egypt', currency]);
  db.run('INSERT INTO users (id, tenant_id, name, email, password, role) VALUES (?, ?, ?, ?, ?, ?)', [userId, tenantId, name, email, hashed, 'admin']);

  const token = jwt.sign({ userId, tenantId }, JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user: { id: userId, name, email, role: 'admin', tenantId } });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const db = getDbSync();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const tenant = db.prepare('SELECT id, name, slug, logo, primary_color, accent_color, country, currency FROM tenants WHERE id = ?').get(user.tenant_id);
  const token = jwt.sign({ userId: user.id, tenantId: user.tenant_id }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, tenantId: user.tenant_id }, tenant });
});

router.get('/me', requireAuth, (req, res) => {
  const db = getDbSync();
  const tenant = db.prepare('SELECT id, name, slug, logo, primary_color, accent_color, country, currency FROM tenants WHERE id = ?').get(req.user.tenant_id);
  res.json({ user: req.user, tenant });
});

export default router;
