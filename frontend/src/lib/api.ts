const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface FetchOptions extends RequestInit {
  token?: string;
}

async function fetchApi<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const { token, ...fetchOptions } = options;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data;
}

// ─── Auth ─────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    fetchApi<{ success: boolean; data: { token: string; user: any } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (data: {
    companyName: string;
    ice: string;
    phone: string;
    name: string;
    email: string;
    password: string;
  }) =>
    fetchApi<{ success: boolean; data: { pendingRegistrationId: string; email: string; expiresInSeconds: number } }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  verifyRegistration: (pendingRegistrationId: string, code: string) =>
    fetchApi<{ success: boolean; data: { token: string; user: any } }>('/auth/register/verify', {
      method: 'POST',
      body: JSON.stringify({ pendingRegistrationId, code }),
    }),
  resendVerificationCode: (pendingRegistrationId: string, email: string) =>
    fetchApi<{ success: boolean; data: { pendingRegistrationId: string; email: string; expiresInSeconds: number } }>('/auth/register/resend-code', {
      method: 'POST',
      body: JSON.stringify({ pendingRegistrationId, email }),
    }),
  requestPasswordReset: (email: string) =>
    fetchApi<{ success: boolean; data: { message: string } }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, newPassword: string) =>
    fetchApi<{ success: boolean; data: { message: string } }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    }),
  getProfile: (token: string) =>
    fetchApi<{ success: boolean; data: any }>('/auth/profile', { token }),
  updateProfile: (token: string, data: { name?: string; email?: string; companyName?: string; currentPassword?: string; newPassword?: string }) =>
    fetchApi<{ success: boolean; data: any }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
      token,
    }),
};

// ─── Tenants (Super Admin) ────────────────────────────────
export const tenantsApi = {
  getAll: (token: string, page = 1, limit = 10, search = '') =>
    fetchApi<any>(`/tenants?page=${page}&limit=${limit}&search=${search}`, { token }),
  getById: (token: string, id: string) =>
    fetchApi<any>(`/tenants/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/tenants', { method: 'POST', body: JSON.stringify(data), token }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/tenants/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/tenants/${id}`, { method: 'DELETE', token }),
};

// ─── Dashboard ────────────────────────────────────────────
export const dashboardApi = {
  getTenantDashboard: (token: string, projectId?: string) =>
    fetchApi<any>(`/dashboard/tenant${projectId ? `?projectId=${projectId}` : ''}`, { token }),
  getSuperAdminDashboard: (token: string) =>
    fetchApi<any>('/dashboard/admin', { token }),
};

// ─── Projects ─────────────────────────────────────────────
export const projectsApi = {
  getAll: (token: string, page = 1, limit = 10, search = '') =>
    fetchApi<any>(`/projects?page=${page}&limit=${limit}&search=${search}`, { token }),
  getById: (token: string, id: string) =>
    fetchApi<any>(`/projects/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/projects', { method: 'POST', body: JSON.stringify(data), token }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/projects/${id}`, { method: 'DELETE', token }),
  getAssignableUsers: (token: string) =>
    fetchApi<any>('/projects/assignable-users', { token }),
  assignUser: (token: string, projectId: string, userId: string) =>
    fetchApi<any>(`/projects/${projectId}/assign`, { method: 'POST', body: JSON.stringify({ userId }), token }),
  unassignUser: (token: string, projectId: string, userId: string) =>
    fetchApi<any>(`/projects/${projectId}/assign/${userId}`, { method: 'DELETE', token }),
};

// ─── Apartments ───────────────────────────────────────────
export const apartmentsApi = {
  getAll: (token: string, page = 1, limit = 10, search = '', projectId = '', status = '') => {
    let url = `/apartments?page=${page}&limit=${limit}&search=${search}`;
    if (projectId) url += `&projectId=${projectId}`;
    if (status) url += `&status=${status}`;
    return fetchApi<any>(url, { token });
  },
  getById: (token: string, id: string) =>
    fetchApi<any>(`/apartments/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/apartments', { method: 'POST', body: JSON.stringify(data), token }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/apartments/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/apartments/${id}`, { method: 'DELETE', token }),
};

// ─── Stores ───────────────────────────────────────────────
export const storesApi = {
  getAll: (token: string, page = 1, limit = 10, search = '', projectId = '', status = '') => {
    let url = `/stores?page=${page}&limit=${limit}&search=${search}`;
    if (projectId) url += `&projectId=${projectId}`;
    if (status) url += `&status=${status}`;
    return fetchApi<any>(url, { token });
  },
  getById: (token: string, id: string) =>
    fetchApi<any>(`/stores/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/stores', { method: 'POST', body: JSON.stringify(data), token }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/stores/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/stores/${id}`, { method: 'DELETE', token }),
};

// ─── Clients ──────────────────────────────────────────────
export const clientsApi = {
  getAll: (token: string, page = 1, limit = 10, search = '') =>
    fetchApi<any>(`/clients?page=${page}&limit=${limit}&search=${search}`, { token }),
  getById: (token: string, id: string) =>
    fetchApi<any>(`/clients/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/clients', { method: 'POST', body: JSON.stringify(data), token }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/clients/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/clients/${id}`, { method: 'DELETE', token }),
};

// ─── Sales ────────────────────────────────────────────────
export const salesApi = {
  getAll: (token: string, page = 1, limit = 10, search = '', status = '') => {
    let url = `/sales?page=${page}&limit=${limit}&search=${search}`;
    if (status) url += `&status=${status}`;
    return fetchApi<any>(url, { token });
  },
  getById: (token: string, id: string) =>
    fetchApi<any>(`/sales/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/sales', { method: 'POST', body: JSON.stringify(data), token }),
  completeSale: (token: string, id: string, data?: any) =>
    fetchApi<any>(`/sales/${id}/complete`, { method: 'PATCH', body: JSON.stringify(data || {}), token }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/sales/${id}`, { method: 'DELETE', token }),
};

// ─── Expenses ─────────────────────────────────────────────
export const expensesApi = {
  getAll: (token: string, page = 1, limit = 10, search = '', projectId = '', category = '') => {
    let url = `/expenses?page=${page}&limit=${limit}&search=${search}`;
    if (projectId) url += `&projectId=${projectId}`;
    if (category) url += `&category=${category}`;
    return fetchApi<any>(url, { token });
  },
  getById: (token: string, id: string) =>
    fetchApi<any>(`/expenses/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/expenses', { method: 'POST', body: JSON.stringify(data), token }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/expenses/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/expenses/${id}`, { method: 'DELETE', token }),
};

// ─── Fournisseurs ────────────────────────────────────────
export const fournisseursApi = {
  getAll: (token: string, page = 1, limit = 10, search = '') =>
    fetchApi<any>(`/fournisseurs?page=${page}&limit=${limit}&search=${search}`, { token }),
  getById: (token: string, id: string) =>
    fetchApi<any>(`/fournisseurs/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/fournisseurs', { method: 'POST', body: JSON.stringify(data), token }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/fournisseurs/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/fournisseurs/${id}`, { method: 'DELETE', token }),
  listAll: (token: string) =>
    fetchApi<any>('/fournisseurs/list/all', { token }),
};

// ─── Users (Tenant) ──────────────────────────────────────
export const usersApi = {
  getAll: (token: string, page = 1, limit = 10, search = '') =>
    fetchApi<any>(`/users?page=${page}&limit=${limit}&search=${search}`, { token }),
  getById: (token: string, id: string) =>
    fetchApi<any>(`/users/${id}`, { token }),
  create: (token: string, data: any) =>
    fetchApi<any>('/users', { method: 'POST', body: JSON.stringify(data), token }),
  update: (token: string, id: string, data: any) =>
    fetchApi<any>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data), token }),
  delete: (token: string, id: string) =>
    fetchApi<any>(`/users/${id}`, { method: 'DELETE', token }),
};

// ─── Notifications ────────────────────────────────────────
export const notificationsApi = {
  getAll: (token: string, page = 1, limit = 20) =>
    fetchApi<any>(`/notifications?page=${page}&limit=${limit}`, { token }),
  getUnreadCount: (token: string) =>
    fetchApi<any>('/notifications/unread-count', { token }),
  markAsRead: (token: string, id: string) =>
    fetchApi<any>(`/notifications/${id}/read`, { method: 'PATCH', token }),
  markAllAsRead: (token: string) =>
    fetchApi<any>('/notifications/read-all', { method: 'PATCH', token }),
};
