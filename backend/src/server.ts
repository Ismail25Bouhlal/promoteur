import express from 'express';
import cors from 'cors';
import { config } from './config';
import { errorHandler } from './middleware/errorHandler';

// Routes
import authRoutes from './modules/auth/auth.routes';
import tenantsRoutes from './modules/tenants/tenants.routes';
import usersRoutes from './modules/users/users.routes';
import projectsRoutes from './modules/projects/projects.routes';
import apartmentsRoutes from './modules/apartments/apartments.routes';
import storesRoutes from './modules/stores/stores.routes';
import clientsRoutes from './modules/clients/clients.routes';
import salesRoutes from './modules/sales/sales.routes';
import expensesRoutes from './modules/expenses/expenses.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import fournisseursRoutes from './modules/fournisseurs/fournisseurs.routes';

const app = express();

// --- Global Middleware ------------------------------------
app.use(cors({ origin: config.frontendUrl, credentials: true }));
app.use(express.json());

// --- Health Check -----------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- API Routes -------------------------------------------
app.use('/api/auth', authRoutes);
app.use('/api/tenants', tenantsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/apartments', apartmentsRoutes);
app.use('/api/stores', storesRoutes);
app.use('/api/clients', clientsRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/fournisseurs', fournisseursRoutes);

// --- Error Handler ----------------------------------------
app.use(errorHandler);

// --- Start Server -----------------------------------------
app.listen(config.port, () => {
  console.log(`\n?? Server running on http://localhost:${config.port}`);
  console.log(`?? Environment: ${config.nodeEnv}`);
  console.log(`?? Frontend URL: ${config.frontendUrl}\n`);
});

export default app;
