import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.join(__dirname, '..', '..', 'data');
const dbPath = path.join(dbDir, 'saas.db');

let database = null;

class Statement {
  constructor(stmt) { this.stmt = stmt; }
  all(...params) {
    if (params.length) this.stmt.bind(params);
    const rows = [];
    while (this.stmt.step()) rows.push(this.stmt.getAsObject());
    this.stmt.free();
    return rows;
  }
  get(...params) {
    if (params.length) this.stmt.bind(params);
    const row = this.stmt.step() ? this.stmt.getAsObject() : null;
    this.stmt.free();
    return row;
  }
  run(...params) {
    if (params.length) this.stmt.bind(params);
    this.stmt.step();
    this.stmt.free();
    const lastId = database.exec("SELECT last_insert_rowid() as id")[0]?.values[0][0];
    const changes = database.getRowsModified();
    saveDb();
    return { changes, lastInsertRowid: lastId };
  }
}

function saveDb() {
  if (!database) return;
  try {
    const data = database.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  } catch (e) { console.error('Save DB error:', e.message); }
}

let schemaInited = false;
function initSchema() {
  if (schemaInited) return;
  schemaInited = true;
  database.run(`CREATE TABLE IF NOT EXISTS tenants (id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, domain TEXT UNIQUE, logo TEXT, primary_color TEXT DEFAULT '#6366f1', accent_color TEXT DEFAULT '#10b981', country TEXT DEFAULT 'egypt', currency TEXT DEFAULT 'EGP', paymob_api_key TEXT, paymob_integration_id TEXT, paymob_iframe_id TEXT, moyasar_api_key TEXT, moyasar_publishable_key TEXT, tap_api_key TEXT, tap_publishable_key TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL, role TEXT DEFAULT 'admin', created_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, name TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, category_id TEXT REFERENCES categories(id) ON DELETE SET NULL, name TEXT NOT NULL, description TEXT, price REAL NOT NULL, compare_price REAL, image TEXT, sku TEXT, stock INTEGER DEFAULT 0, is_active INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, customer_name TEXT, customer_phone TEXT, customer_email TEXT, total REAL NOT NULL, status TEXT DEFAULT 'pending', payment_method TEXT, payment_gateway TEXT, payment_id TEXT, notes TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS order_items (id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, product_id TEXT REFERENCES products(id) ON DELETE SET NULL, product_name TEXT NOT NULL, quantity INTEGER NOT NULL, unit_price REAL NOT NULL, total REAL NOT NULL)`);
  database.run(`CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, order_id TEXT REFERENCES orders(id) ON DELETE SET NULL, gateway TEXT NOT NULL, gateway_transaction_id TEXT, amount REAL NOT NULL, currency TEXT NOT NULL, status TEXT DEFAULT 'pending', metadata TEXT, created_at TEXT DEFAULT (datetime('now')))`);

  // === REVERSE MARKETPLACE: Request & Bid Engine ===
  database.run(`CREATE TABLE IF NOT EXISTS request_categories (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, name TEXT NOT NULL, name_ar TEXT, icon TEXT DEFAULT 'Package', created_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS marketplace_requests (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, buyer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, category_id TEXT REFERENCES request_categories(id) ON DELETE SET NULL, title TEXT NOT NULL, description TEXT NOT NULL, specs TEXT DEFAULT '{}', quantity INTEGER DEFAULT 1, budget_min REAL, budget_max REAL, currency TEXT DEFAULT 'EGP', deadline TEXT, location TEXT, status TEXT DEFAULT 'open', is_featured INTEGER DEFAULT 0, view_count INTEGER DEFAULT 0, bid_count INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS request_images (id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES marketplace_requests(id) ON DELETE CASCADE, url TEXT NOT NULL, is_primary INTEGER DEFAULT 0)`);
  database.run(`CREATE TABLE IF NOT EXISTS merchant_profiles (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, company_name TEXT, phone TEXT, whatsapp TEXT, bio TEXT, specialties TEXT DEFAULT '[]', rating REAL DEFAULT 0, total_bids INTEGER DEFAULT 0, win_rate REAL DEFAULT 0, is_verified INTEGER DEFAULT 0, is_active INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS bids (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, request_id TEXT NOT NULL REFERENCES marketplace_requests(id) ON DELETE CASCADE, merchant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, amount REAL NOT NULL, currency TEXT DEFAULT 'EGP', delivery_days INTEGER, notes TEXT, terms TEXT, status TEXT DEFAULT 'pending', is_winner INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS bid_attachments (id TEXT PRIMARY KEY, bid_id TEXT NOT NULL REFERENCES bids(id) ON DELETE CASCADE, url TEXT NOT NULL, name TEXT)`);
  database.run(`CREATE TABLE IF NOT EXISTS deposits (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, request_id TEXT REFERENCES marketplace_requests(id) ON DELETE SET NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, user_type TEXT NOT NULL, amount REAL NOT NULL, currency TEXT DEFAULT 'EGP', gateway TEXT, gateway_transaction_id TEXT, status TEXT DEFAULT 'pending', created_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS commissions (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, request_id TEXT NOT NULL REFERENCES marketplace_requests(id) ON DELETE CASCADE, bid_id TEXT REFERENCES bids(id) ON DELETE SET NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, user_type TEXT NOT NULL, type TEXT NOT NULL, amount REAL NOT NULL, currency TEXT DEFAULT 'EGP', status TEXT DEFAULT 'pending', gateway TEXT, gateway_transaction_id TEXT, created_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, type TEXT NOT NULL, title TEXT NOT NULL, body TEXT, data TEXT DEFAULT '{}', is_read INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')))`);
  database.run(`CREATE TABLE IF NOT EXISTS request_views (id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES marketplace_requests(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at TEXT DEFAULT (datetime('now')))`);

  // === Indexes for performance ===
  database.run('CREATE INDEX IF NOT EXISTS idx_requests_tenant_status ON marketplace_requests(tenant_id, status)');
  database.run('CREATE INDEX IF NOT EXISTS idx_requests_buyer ON marketplace_requests(buyer_id)');
  database.run('CREATE INDEX IF NOT EXISTS idx_requests_category ON marketplace_requests(category_id)');
  database.run('CREATE INDEX IF NOT EXISTS idx_bids_request ON bids(request_id)');
  database.run('CREATE INDEX IF NOT EXISTS idx_bids_merchant ON bids(merchant_id)');
  database.run('CREATE INDEX IF NOT EXISTS idx_bids_tenant ON bids(tenant_id)');
  database.run('CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read)');
  database.run('CREATE INDEX IF NOT EXISTS idx_merchant_specialties ON merchant_profiles(tenant_id)');
  database.run('CREATE INDEX IF NOT EXISTS idx_deposits_user ON deposits(user_id)');

  saveDb();
}

function prepare(sql) {
  return new Statement(database.prepare(sql));
}

export async function getDb() {
  if (database) return { prepare, exec: (sql) => database.exec(sql), run: (sql, params) => { database.run(sql, params); saveDb(); } };
  const SQL = await initSqlJs();
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    database = new SQL.Database(buffer);
  } else {
    if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
    database = new SQL.Database();
  }
  database.run('PRAGMA foreign_keys = ON');
  initSchema();
  return { prepare, exec: (sql) => database.exec(sql), run: (sql, params) => { database.run(sql, params); saveDb(); } };
}

export function getDbSync() {
  if (!database) throw new Error('Database not initialized. Call getDb() first.');
  return { prepare, exec: (sql) => database.exec(sql), run: (sql, params) => { database.run(sql, params); saveDb(); } };
}

export default getDb;
