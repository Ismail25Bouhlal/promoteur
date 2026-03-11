'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import StatCard from '@/components/ui/StatCard';
import Badge from '@/components/ui/Badge';
import { useAuth } from '@/lib/auth';
import { dashboardApi } from '@/lib/api';
import { SuperAdminDashboard } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Building2, Users, DollarSign, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminDashboardPage() {
  const { token } = useAuth();
  const [data, setData] = useState<SuperAdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      dashboardApi
        .getSuperAdminDashboard(token)
        .then((res) => setData(res.data))
        .catch((err) => toast.error(err.message))
        .finally(() => setLoading(false));
    }
  }, [token]);

  return (
    <DashboardLayout requiredRoles={['SUPER_ADMIN']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tableau de bord Admin</h1>
          <p className="text-gray-500 mt-1">Vue d&apos;ensemble de la plateforme</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : data ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Total Tenants" value={data.tenants.total} icon={Building2} color="blue" />
              <StatCard title="Tenants Actifs" value={data.tenants.active} icon={CheckCircle} color="green" />
              <StatCard title="Tenants Suspendus" value={data.tenants.suspended} icon={XCircle} color="red" />
              <StatCard title="Revenu Mensuel (MRR)" value={formatCurrency(data.mrr)} icon={DollarSign} color="purple" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StatCard title="Total Utilisateurs" value={data.totalUsers} icon={Users} color="yellow" subtitle="Hors super admins" />
              <StatCard title="Tenants Annulés" value={data.tenants.cancelled} icon={AlertCircle} color="red" />
            </div>

            {/* Recent Tenants */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Tenants Récents</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Entreprise</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Plan</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Statut</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Utilisateurs</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Projets</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Créé le</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentTenants.map((t) => (
                      <tr key={t.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium text-gray-900">{t.companyName}</td>
                        <td className="py-3 px-4"><Badge text={t.subscriptionPlan} /></td>
                        <td className="py-3 px-4"><Badge text={t.subscriptionStatus} /></td>
                        <td className="py-3 px-4 text-gray-600">{t._count?.users ?? 0}</td>
                        <td className="py-3 px-4 text-gray-600">{t._count?.projects ?? 0}</td>
                        <td className="py-3 px-4 text-gray-600">{formatDate(t.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
