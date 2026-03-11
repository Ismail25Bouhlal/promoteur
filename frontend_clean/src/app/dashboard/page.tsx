'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import StatCard from '@/components/ui/StatCard';
import Badge from '@/components/ui/Badge';
import { useAuth } from '@/lib/auth';
import { dashboardApi, projectsApi } from '@/lib/api';
import { TenantDashboard, Project } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  DollarSign,
  TrendingUp,
  Home,
  Users,
  Building2,
  ShoppingCart,
  Filter,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function TenantDashboardPage() {
  const { token } = useAuth();
  const [data, setData] = useState<TenantDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  // Load projects list for the filter
  useEffect(() => {
    if (token) {
      projectsApi
        .getAll(token, 1, 1000)
        .then((res) => setProjects(res.data || []))
        .catch(() => {});
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      setLoading(true);
      dashboardApi
        .getTenantDashboard(token, selectedProjectId || undefined)
        .then((res) => setData(res.data))
        .catch((err) => toast.error(err.message))
        .finally(() => setLoading(false));
    }
  }, [token, selectedProjectId]);

  return (
    <DashboardLayout requiredRoles={['TENANT_ADMIN', 'COMMERCIAL', 'FINANCE']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
            <p className="text-gray-500 mt-1">
              {selectedProjectId
                ? `Projet : ${projects.find((p) => p.id === selectedProjectId)?.name}`
                : "Vue d'ensemble de votre activité"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
            >
              <option value="">Tous les projets</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : data ? (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Total Ventes"
                value={formatCurrency(data.revenue.totalSales)}
                icon={DollarSign}
                color="green"
                subtitle={`${data.revenue.salesCount} ventes`}
              />
              <StatCard
                title="Total Dépenses"
                value={formatCurrency(data.revenue.totalExpenses)}
                icon={TrendingUp}
                color="red"
                subtitle={`${data.revenue.expensesCount} dépenses`}
              />
              <StatCard
                title="Bénéfice Brut"
                value={formatCurrency(data.revenue.grossProfit)}
                icon={DollarSign}
                color={data.revenue.grossProfit >= 0 ? 'blue' : 'red'}
              />
              <StatCard
                title="Appartements Disponibles"
                value={data.apartments.available}
                icon={Home}
                color="blue"
                subtitle={`${data.apartments.sold} vendus, ${data.apartments.reserved} réservés`}
              />
            </div>

            {/* Secondary Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StatCard title="Projets" value={data.counts.projects} icon={Building2} color="purple" />
              <StatCard title="Clients" value={data.counts.clients} icon={Users} color="yellow" />
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Sales */}
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Ventes Récentes</h3>
                {data.recentSales.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">Aucune vente récente</p>
                ) : (
                  <div className="space-y-3">
                    {data.recentSales.map((sale) => (
                      <div key={sale.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {sale.apartment?.project?.name} - Apt {sale.apartment?.number}
                          </p>
                          <p className="text-xs text-gray-500">{sale.client?.name} · {formatDate(sale.saleDate)}</p>
                        </div>
                        <p className="text-sm font-semibold text-green-600">
                          {formatCurrency(sale.salePrice)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Expenses */}
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Dépenses Récentes</h3>
                {data.recentExpenses.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">Aucune dépense récente</p>
                ) : (
                  <div className="space-y-3">
                    {data.recentExpenses.map((expense) => (
                      <div key={expense.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{expense.title}</p>
                          <p className="text-xs text-gray-500">
                            {expense.project?.name} · {expense.category} · {formatDate(expense.expenseDate)}
                          </p>
                        </div>
                        <p className="text-sm font-semibold text-red-600">
                          -{formatCurrency(expense.amount)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
