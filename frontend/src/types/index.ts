// ─── Auth ─────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'SUPER_ADMIN' | 'TENANT_ADMIN' | 'COMMERCIAL' | 'FINANCE';
  tenantId: string | null;
  companyName: string | null;
}

export interface LoginResponse {
  token: string;
  user: User;
}

// ─── Tenant ───────────────────────────────────────────────
export interface Tenant {
  id: string;
  companyName: string;
  ice: string;
  address: string;
  phone: string;
  email: string;
  subscriptionPlan: 'STARTER' | 'PRO' | 'ENTERPRISE';
  subscriptionStatus: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
  createdAt: string;
  _count?: {
    users: number;
    projects: number;
    apartments?: number;
    sales?: number;
  };
}

// ─── Project ──────────────────────────────────────────────
export interface ProjectAssignment {
  id: string;
  projectId: string;
  userId: string;
  role: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export interface Project {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  projectType: 'APARTMENTS' | 'STORES' | 'MIXED';
  status: 'PLANNING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  startDate: string;
  createdAt: string;
  _count?: {
    apartments: number;
    stores?: number;
    expenses: number;
  };
  assignments?: ProjectAssignment[];
}

export interface Store {
  id: string;
  tenantId: string;
  projectId: string;
  number: string;
  storeType: 'BUREAU' | 'GARAGE';
  floor: number;
  surface: number;
  price: number;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  createdAt: string;
  project?: { name: string };
}

// ─── Apartment ────────────────────────────────────────────
export interface Apartment {
  id: string;
  tenantId: string;
  projectId: string;
  number: string;
  floor: number;
  surface: number;
  price: number;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  createdAt: string;
  project?: { name: string };
  sale?: Sale;
}

// ─── Client ───────────────────────────────────────────────
export interface Client {
  id: string;
  tenantId: string;
  name: string;
  cin: string;
  phone: string;
  email: string | null;
  address: string | null;
  createdAt: string;
  _count?: { sales: number };
}

// ─── Sale ─────────────────────────────────────────────────
export interface Sale {
  id: string;
  tenantId: string;
  apartmentId?: string | null;
  storeId?: string | null;
  clientId: string;
  salePrice: number;
  paidAmount: number;
  status: 'RESERVED' | 'SOLD';
  paymentMethod?: 'CASH' | 'CHEQUE';
  chequeNumber?: string;
  chequeDueDate?: string;
  saleDate: string;
  createdAt: string;
  apartment?: {
    number: string;
    floor?: number;
    surface?: number;
    price?: number;
    project?: { name: string };
  };
  store?: {
    number: string;
    floor?: number;
    surface?: number;
    price?: number;
    project?: { name: string };
  };
  client?: {
    name: string;
    cin?: string;
    phone?: string;
  };
}

// ─── Expense ──────────────────────────────────────────────
export interface Expense {
  id: string;
  tenantId: string;
  projectId: string;
  title: string;
  amount: number;
  paidAmount: number;
  category: string;
  paymentMethod: 'ESPECE' | 'CHEQUE';
  chequeNumber?: string | null;
  chequeDueDate?: string | null;
  fournisseurId?: string | null;
  expenseDate: string;
  createdAt: string;
  project?: { name: string };
  fournisseur?: { id: string; name: string };
}

// ─── Fournisseur ──────────────────────────────────────────
export interface Fournisseur {
  id: string;
  tenantId: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  createdAt: string;
}

// ─── User (tenant) ───────────────────────────────────────
export interface TenantUser {
  id: string;
  name: string;
  email: string;
  role: 'TENANT_ADMIN' | 'COMMERCIAL' | 'FINANCE';
  isActive: boolean;
  createdAt: string;
}

// ─── API Response ─────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ─── Dashboard ────────────────────────────────────────────
export interface TenantDashboard {
  revenue: {
    totalSales: number;
    totalExpenses: number;
    grossProfit: number;
    salesCount: number;
    expensesCount: number;
  };
  apartments: {
    available: number;
    reserved: number;
    sold: number;
  };
  counts: {
    projects: number;
    clients: number;
  };
  recentSales: Sale[];
  recentExpenses: Expense[];
}

export interface SuperAdminDashboard {
  tenants: {
    total: number;
    active: number;
    suspended: number;
    cancelled: number;
  };
  mrr: number;
  totalUsers: number;
  recentTenants: Tenant[];
}
