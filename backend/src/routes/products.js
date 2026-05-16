import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { getDbSync } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const db = getDbSync();
  const { category, search, active } = req.query;
  let sql = 'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.tenant_id = ?';
  const params = [req.tenantId];
  if (category) { sql += ' AND p.category_id = ?'; params.push(category); }
  if (search) { sql += ' AND p.name LIKE ?'; params.push(`%${search}%`); }
  if (active !== undefined) { sql += ' AND p.is_active = ?'; params.push(active === 'true' ? 1 : 0); }
  sql += ' ORDER BY p.created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

router.get('/categories', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  res.json(getDbSync().prepare('SELECT * FROM categories WHERE tenant_id = ? ORDER BY name').all(req.tenantId));
});

router.post('/categories', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Category name required' });
  const id = uuid();
  getDbSync().run('INSERT INTO categories (id, tenant_id, name) VALUES (?, ?, ?)', [id, req.tenantId, name]);
  res.status(201).json({ id, name });
});

router.post('/', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const { name, description, price, compare_price, image, sku, stock, category_id } = req.body;
  if (!name || price === undefined) return res.status(400).json({ error: 'Name and price required' });
  const id = uuid();
  getDbSync().run('INSERT INTO products (id, tenant_id, name, description, price, compare_price, image, sku, stock, category_id) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [id, req.tenantId, name, description || '', Number(price), compare_price ? Number(compare_price) : null, image || null, sku || null, stock || 0, category_id || null]);
  const product = getDbSync().prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.status(201).json(product);
});

router.get('/:id', requireAuth, (req, res) => {
  const product = getDbSync().prepare('SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ? AND p.tenant_id = ?').get(req.params.id, req.tenantId);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

router.put('/:id', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const db = getDbSync();
  const existing = db.prepare('SELECT id FROM products WHERE id = ? AND tenant_id = ?').get(req.params.id, req.tenantId);
  if (!existing) return res.status(404).json({ error: 'Product not found' });
  const { name, description, price, compare_price, image, sku, stock, is_active, category_id } = req.body;
  db.run('UPDATE products SET name=COALESCE(?,name), description=COALESCE(?,description), price=COALESCE(?,price), compare_price=COALESCE(?,compare_price), image=COALESCE(?,image), sku=COALESCE(?,sku), stock=COALESCE(?,stock), is_active=COALESCE(?,is_active), category_id=COALESCE(?,category_id), updated_at=datetime(\'now\') WHERE id=?',
    [name || null, description || null, price ? Number(price) : null, compare_price ? Number(compare_price) : null, image || null, sku || null, stock !== undefined ? Number(stock) : null, is_active !== undefined ? (is_active ? 1 : 0) : null, category_id || null, req.params.id]);
  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id));
});

router.delete('/:id', requireAuth, (req, res) => {
  if (req.user.tenant_id !== req.tenantId) return res.status(403).json({ error: 'Forbidden' });
  const existing = getDbSync().prepare('SELECT id FROM products WHERE id = ? AND tenant_id = ?').get(req.params.id, req.tenantId);
  if (!existing) return res.status(404).json({ error: 'Product not found' });
  getDbSync().run('DELETE FROM products WHERE id = ?', [req.params.id]);
  res.json({ message: 'Product deleted' });
});

export default router;
