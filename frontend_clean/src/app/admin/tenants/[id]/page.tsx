'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Badge from '@/components/ui/Badge';
import { useAuth } from '@/lib/auth';
import { tenantsApi } from '@/lib/api';
import { Tenant } from '@/types';
import { formatDate, formatCurrency } from '@/lib/utils';
import { ArrowLeft, Building2, Users, FolderKanban, Pencil, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function TenantDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { token } = useAuth();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    companyName: '',
    ice: '',
    address: '',
    phone: '',
    email: '',
    subscriptionPlan: 'STARTER',
    subscriptionStatus: 'ACTIVE',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (token && id) {
      tenantsApi
        .getById(token, id)
        .then((res) => {
          setTenant(res.data);
          setForm({
            companyName: res.data.companyName,
            ice: res.data.ice || '',
            address: res.data.address || '',
            phone: res.data.phone || '',
            email: res.data.email || '',
            subscriptionPlan: res.data.subscriptionPlan,
            subscriptionStatus: res.data.subscriptionStatus,
          });
        })
        .catch((err) => toast.error(err.message))
        .finally(() => setLoading(false));
    }
  }, [token, id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !id) return;
    setSaving(true);
    try {
      const res = await tenantsApi.update(token, id, form);
      setTenant(res.data);
      setEditing(false);
      toast.success('Tenant mis à jour');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (status: string) => {
    if (!token || !id) return;
    try {
      const res = await tenantsApi.update(token, id, { subscriptionStatus: status });
      setTenant(res.data);
      setForm((prev) => ({ ...prev, subscriptionStatus: status }));
      toast.success(`Tenant ${status === 'ACTIVE' ? 'activé' : status === 'SUSPENDED' ? 'suspendu' : 'annulé'}`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  return (
    <DashboardLayout requiredRoles={['SUPER_ADMIN']}>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push('/admin/tenants')} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Détails du Tenant</h1>
            <p className="text-gray-500 mt-1">Informations et gestion de l&apos;abonnement</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : !tenant ? (
          <div className="card text-center py-12">
            <p className="text-gray-500">Tenant introuvable</p>
            <Link href="/admin/tenants" className="text-primary-600 hover:underline mt-2 inline-block">
              Retour à la liste
            </Link>
          </div>
        ) : editing ? (
          /* Edit Form */
          <form onSubmit={handleUpdate} className="card space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Pencil size={18} /> Modifier les informations
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Nom de l&apos;entreprise *</label>
                <input name="companyName" value={form.companyName} onChange={onChange} className="input" required />
              </div>
              <div>
                <label className="label">ICE</label>
                <input name="ice" value={form.ice} onChange={onChange} className="input" />
              </div>
              <div>
                <label className="label">Téléphone</label>
                <input name="phone" value={form.phone} onChange={onChange} className="input" />
              </div>
              <div>
                <label className="label">Email</label>
                <input name="email" type="email" value={form.email} onChange={onChange} className="input" />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Adresse</label>
                <textarea name="address" value={form.address} onChange={onChange} className="input" rows={2} />
              </div>
              <div>
                <label className="label">Plan</label>
                <select name="subscriptionPlan" value={form.subscriptionPlan} onChange={onChange} className="input">
                  <option value="STARTER">STARTER</option>
                  <option value="PRO">PRO</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                </select>
              </div>
              <div>
                <label className="label">Statut</label>
                <select name="subscriptionStatus" value={form.subscriptionStatus} onChange={onChange} className="input">
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setEditing(false)} className="btn-secondary">Annuler</button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Enregistrement...' : 'Mettre à jour'}
              </button>
            </div>
          </form>
        ) : (
          /* Detail View */
          <>
            {/* Info Card */}
            <div className="card">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-primary-100 flex items-center justify-center">
                    <Building2 className="text-primary-600" size={28} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{tenant.companyName}</h2>
                    <p className="text-gray-500">{tenant.ice || 'ICE non renseigné'}</p>
                  </div>
                </div>
                <button onClick={() => setEditing(true)} className="btn-secondary flex items-center gap-2">
                  <Pencil size={16} /> Modifier
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Email</p>
                  <p className="text-gray-800">{tenant.email || '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Téléphone</p>
                  <p className="text-gray-800">{tenant.phone || '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Adresse</p>
                  <p className="text-gray-800">{tenant.address || '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Plan</p>
                  <Badge text={tenant.subscriptionPlan} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Statut</p>
                  <Badge text={tenant.subscriptionStatus} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Créé le</p>
                  <p className="text-gray-800">{formatDate(tenant.createdAt)}</p>
                </div>
              </div>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="card flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Users className="text-blue-600" size={24} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{tenant._count?.users ?? 0}</p>
                  <p className="text-sm text-gray-500">Utilisateurs</p>
                </div>
              </div>
              <div className="card flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                  <FolderKanban className="text-green-600" size={24} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{tenant._count?.projects ?? 0}</p>
                  <p className="text-sm text-gray-500">Projets</p>
                </div>
              </div>
            </div>

            {/* Subscription Actions */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions Abonnement</h3>
              <div className="flex flex-wrap gap-3">
                {tenant.subscriptionStatus !== 'ACTIVE' && (
                  <button onClick={() => toggleStatus('ACTIVE')} className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 font-medium transition-colors">
                    <CheckCircle size={16} /> Activer
                  </button>
                )}
                {tenant.subscriptionStatus !== 'SUSPENDED' && (
                  <button onClick={() => toggleStatus('SUSPENDED')} className="flex items-center gap-2 px-4 py-2 bg-yellow-50 text-yellow-700 rounded-lg hover:bg-yellow-100 font-medium transition-colors">
                    <XCircle size={16} /> Suspendre
                  </button>
                )}
                {tenant.subscriptionStatus !== 'CANCELLED' && (
                  <button onClick={() => toggleStatus('CANCELLED')} className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 font-medium transition-colors">
                    <XCircle size={16} /> Annuler
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
