import express from 'express';
import cors from 'cors';
import getDb from './config/db.js';
import { resolveTenant } from './middleware/tenant.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import tenantRoutes from './routes/tenants.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payments.js';
import dashboardRoutes from './routes/dashboard.js';
import requestRoutes from './routes/requests.js';
import bidRoutes from './routes/bids.js';
import notificationRoutes from './routes/notifications.js';
import matchingRoutes from './routes/matching.js';
import commissionRoutes from './routes/commissions.js';
const app = express();
const PORT = process.env.PORT || 7777;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/tenant', resolveTenant, tenantRoutes);
app.use('/api/products', resolveTenant, productRoutes);
app.use('/api/orders', resolveTenant, orderRoutes);
app.use('/api/payments', resolveTenant, paymentRoutes);
app.use('/api/dashboard', resolveTenant, dashboardRoutes);
app.use('/api/requests', resolveTenant, requestRoutes);
app.use('/api/bids', resolveTenant, bidRoutes);
app.use('/api/notifications', resolveTenant, notificationRoutes);
app.use('/api/matching', resolveTenant, matchingRoutes);
app.use('/api/commissions', resolveTenant, commissionRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use(errorHandler);

getDb().then(() => {
  app.listen(PORT, () => {
    console.log(`\n  ✓ SaaS Backend running on http://localhost:${PORT}`);
    console.log(`  ✓ Health: http://localhost:${PORT}/api/health\n`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
