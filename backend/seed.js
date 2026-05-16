import getDb from './src/config/db.js';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';

async function seed() {
  const db = await getDb();

  const existing = db.prepare('SELECT COUNT(*) as count FROM tenants').get();
  if (existing && existing.count > 0) {
    console.log('Database already has data. Delete data/saas.db to re-seed.');
    process.exit(0);
  }

  console.log('Seeding database...\n');

  const password = bcrypt.hashSync('123456', 10);

  const tenants = [
    { id: uuid(), name: 'متجر الأزياء العربي', slug: 'fashion-store', country: 'egypt', currency: 'EGP', primary_color: '#6366f1', accent_color: '#10b981' },
    { id: uuid(), name: 'متجر الإلكترونيات السعودي', slug: 'electronics-store', country: 'saudi', currency: 'SAR', primary_color: '#f59e0b', accent_color: '#3b82f6' },
    { id: uuid(), name: 'متجر الهدايا الخليجي', slug: 'gifts-store', country: 'uae', currency: 'AED', primary_color: '#ec4899', accent_color: '#8b5cf6' },
  ];

  for (const t of tenants) {
    db.run('INSERT INTO tenants (id, name, slug, country, currency, primary_color, accent_color) VALUES (?, ?, ?, ?, ?, ?, ?)', [t.id, t.name, t.slug, t.country, t.currency, t.primary_color, t.accent_color]);
    const email = `admin@${t.slug}.com`;
    db.run('INSERT INTO users (id, tenant_id, name, email, password, role) VALUES (?, ?, ?, ?, ?, ?)', [uuid(), t.id, `مدير ${t.name}`, email, password, 'admin']);
    console.log(`  ✓ ${t.name} — email: ${email} / password: 123456`);
  }

  const catNames = ['ملابس', 'إكسسوارات', 'أحذية', 'جوالات', 'إلكترونيات'];
  const cats = {};
  for (const t of tenants) {
    cats[t.id] = [];
    for (const name of catNames) {
      const id = uuid();
      db.run('INSERT INTO categories (id, tenant_id, name) VALUES (?, ?, ?)', [id, t.id, name]);
      cats[t.id].push({ id, name });
    }
  }

  const products = [
    { name: 'تيشيرت قطني', price: 150, cat: 'ملابس' },
    { name: 'بنطلون جينز', price: 350, cat: 'ملابس' },
    { name: 'ساعة يد فاخرة', price: 1200, cat: 'إكسسوارات' },
    { name: 'نظارة شمسية', price: 450, cat: 'إكسسوارات' },
    { name: 'حذاء رياضي', price: 650, cat: 'أحذية' },
    { name: 'جوال ايفون 15', price: 35000, cat: 'جوالات' },
    { name: 'سماعات بلوتوث', price: 550, cat: 'إكسسوارات' },
    { name: 'شاحن سريع', price: 200, cat: 'إلكترونيات' },
    { name: 'كاميرا مراقبة', price: 1800, cat: 'إلكترونيات' },
    { name: 'عطر فرنسي', price: 850, cat: 'إكسسوارات' },
  ];

  for (const t of tenants) {
    for (let i = 0; i < 10; i++) {
      const pt = products[i % products.length];
      const cat = cats[t.id].find(c => c.name === pt.cat) || cats[t.id][0];
      db.run('INSERT INTO products (id, tenant_id, category_id, name, description, price, stock) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [uuid(), t.id, cat.id, pt.name, `وصف ${pt.name}`, pt.price + Math.floor(Math.random() * 200), Math.floor(Math.random() * 100)]);
    }
  }

  const customers = [
    { name: 'أحمد محمد', phone: '01012345678' },
    { name: 'سارة علي', phone: '01198765432' },
    { name: 'خالد عبدالله', phone: '01234567890' },
    { name: 'نورة أحمد', phone: '0551234567' },
    { name: 'فيصل عمر', phone: '0569876543' },
  ];

  for (const t of tenants) {
    const prods = db.prepare('SELECT id, name, price FROM products WHERE tenant_id = ? LIMIT 20').all(t.id);
    for (let i = 0; i < 8; i++) {
      const cust = customers[i % customers.length];
      const itemCount = 1 + Math.floor(Math.random() * 3);
      let total = 0;
      const orderItems = [];
      for (let j = 0; j < itemCount; j++) {
        const p = prods[Math.floor(Math.random() * prods.length)];
        const qty = 1 + Math.floor(Math.random() * 3);
        const lineTotal = p.price * qty;
        total += lineTotal;
        orderItems.push({ product_id: p.id, product_name: p.name, quantity: qty, unit_price: p.price, total: lineTotal });
      }
      const daysAgo = Math.floor(Math.random() * 30);
      const date = new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 19).replace('T', ' ');
      const statuses = ['pending', 'paid', 'paid', 'paid', 'cancelled'];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const oid = uuid();
      db.run('INSERT INTO orders (id, tenant_id, customer_name, customer_phone, total, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [oid, t.id, cust.name, cust.phone, total, status, date]);
      for (const item of orderItems) {
        db.run('INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [uuid(), oid, item.product_id, item.product_name, item.quantity, item.unit_price, item.total]);
      }
    }
  }

  // === SEED REVERSE MARKETPLACE ===
  console.log('\n--- Seeding Reverse Marketplace ---\n');

  const requestCatNames = { fashion: ['ملابس رجالية', 'ملابس نسائية', 'إكسسوارات', 'أحذية', 'حقائب'], electronics: ['جوالات', 'لابتوب', 'سماعات', 'شواحن', 'كاميرات'], gifts: ['هدايا', 'ورود', 'عطور', 'ساعات', 'شوكولاتة'] };
  const tenantSlugs = { 'fashion-store': 'fashion', 'electronics-store': 'electronics', 'gifts-store': 'gifts' };
  const reqCats = {};

  for (const t of tenants) {
    reqCats[t.id] = [];
    const slugKey = tenantSlugs[t.slug] || 'fashion';
    for (const name of requestCatNames[slugKey]) {
      const id = uuid();
      db.run('INSERT INTO request_categories (id, tenant_id, name, name_ar) VALUES (?,?,?,?)', [id, t.id, name, name]);
      reqCats[t.id].push({ id, name });
    }
  }

  const sampleRequests = [
    { title: 'مطلوب توريد 500 قطعة ملابس مدرسية', desc: 'نبحث عن مورد موثوق لتوريد 500 قطعة ملابس مدرسية بجودة عالية. يفضل من لديه خبرة في مجال الأزياء المدرسية.', budget_min: 15000, budget_max: 25000, cat: 'ملابس رجالية', qty: 500 },
    { title: 'أحتاج 100 كرسي مكتبي تنفيذي', desc: 'مطلوب كراسي مكتبية تنفيذية جلدية بمواصفات عالية للتوريد لشركة مقاولات.', budget_min: 30000, budget_max: 50000, cat: 'ملابس رجالية', qty: 100 },
    { title: 'مطلوب تصميم مواقع انترنت', desc: 'أبحث عن مصمم ومطور ويب لتصميم موقع متجر إلكتروني متكامل مع لوحة تحكم.', budget_min: 5000, budget_max: 15000, cat: 'لابتوب', qty: 1 },
    { title: 'توريد مواد بناء لمشروع سكني', desc: 'مطلوب توريد مواد بناء لمشروع سكني مكون من 12 وحدة. تشمل الطابوق والاسمنت والحديد.', budget_min: 200000, budget_max: 350000, cat: 'هدايا', qty: 1 },
    { title: 'مطلوب مطبع لتغليف 10000 هدية', desc: 'نبحث عن مطبعة متخصصة في تغليف وتجهيز الهدايا لتغليف 10000 هدية بمناسبة العيد.', budget_min: 8000, budget_max: 12000, cat: 'هدايا', qty: 10000 },
  ];

  const merchants = [
    { name: 'مؤسسة النخبة للتجارة', slug: 'alnokhba', specialties: [0, 1], company: 'شركة النخبة للتجارة', phone: '0501234567' },
    { name: 'مجموعة الفخامة', slug: 'alfakhama', specialties: [0, 3], company: 'مجموعة الفخامة القابضة', phone: '0559876543' },
    { name: 'شركة الإبداع التقني', slug: 'alebdaa', specialties: [2], company: 'شركة الإبداع التقني', phone: '0561122334' },
  ];

  for (const t of tenants) {
    for (const m of merchants) {
      const mid = uuid();
      const memail = `merchant_${m.slug}@${t.slug}.com`;
      const specialIds = m.specialties.map(i => reqCats[t.id][i]?.id).filter(Boolean);
      db.run('INSERT INTO users (id, tenant_id, name, email, password, role) VALUES (?,?,?,?,?,?)',
        [mid, t.id, m.name, memail, password, 'merchant']);
      db.run('INSERT INTO merchant_profiles (id, tenant_id, user_id, company_name, phone, whatsapp, bio, specialties, is_verified, rating) VALUES (?,?,?,?,?,?,?,?,1,?)',
        [uuid(), t.id, mid, m.company, m.phone, m.phone, `متخصصون في ${m.name}`, JSON.stringify(specialIds), 4.5]);
      console.log(`  ✓ Merchant ${m.name} @ ${t.name} — ${memail} / 123456`);
    }

    for (let i = 0; i < sampleRequests.length; i++) {
      const sr = sampleRequests[i % sampleRequests.length];
      const catId = reqCats[t.id].find(c => c.name === sr.cat)?.id || reqCats[t.id][0].id;
      const buyerId = db.prepare('SELECT id FROM users WHERE tenant_id = ? AND role = ?').get(t.id, 'admin').id;
      const daysAgo = Math.floor(Math.random() * 14);
      const date = new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 19).replace('T', ' ');
      const rid = uuid();
      const statuses = ['open', 'open', 'open', 'open', 'awarded'];
      const rstatus = statuses[i % statuses.length];
      db.run('INSERT INTO marketplace_requests (id, tenant_id, buyer_id, category_id, title, description, quantity, budget_min, budget_max, currency, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        [rid, t.id, buyerId, catId, sr.title + ` (${t.name})`, sr.desc, sr.qty, sr.budget_min, sr.budget_max, t.currency, rstatus, date]);

      // Add some bids to open requests
      if (rstatus === 'open' || rstatus === 'awarded') {
        const merchantsList = db.prepare('SELECT id FROM users WHERE tenant_id = ? AND role = ?').all(t.id, 'merchant');
        const bidCount = 1 + Math.floor(Math.random() * 2);
        for (let b = 0; b < Math.min(bidCount, merchantsList.length); b++) {
          const m = merchantsList[b];
          const bidAmount = sr.budget_min + Math.floor(Math.random() * (sr.budget_max - sr.budget_min) * 0.8);
          const bidId = uuid();
          const bidDays = 7 + Math.floor(Math.random() * 30);
          db.run('INSERT INTO bids (id, tenant_id, request_id, merchant_id, amount, currency, delivery_days, notes, status) VALUES (?,?,?,?,?,?,?,?,?)',
            [bidId, t.id, rid, m.id, bidAmount, t.currency, bidDays, 'نقدم أفضل الأسعار والجودة', rstatus === 'awarded' && b === 0 ? 'accepted' : 'pending']);
          db.run('UPDATE marketplace_requests SET bid_count = bid_count + 1 WHERE id = ?', [rid]);
        }
      }
      console.log(`  ✓ Request: ${sr.title.slice(0, 30)}... @ ${t.name}`);
    }
  }

  console.log('\n✓ Database seeded successfully!\n');
  console.log('Login credentials:');
  tenants.forEach(t => console.log(`  ${t.name}: admin@${t.slug}.com / 123456`));
  console.log('\nMerchant credentials:');
  for (const t of tenants) {
    for (const m of merchants) {
      console.log(`  ${m.name} @ ${t.name}: merchant_${m.name}@${t.slug}.com / 123456`);
    }
  }
  process.exit(0);
}

seed().catch(err => { console.error('Seed failed:', err); process.exit(1); });
