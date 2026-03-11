'use client';

import { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import SearchBar from '@/components/ui/SearchBar';
import Pagination from '@/components/ui/Pagination';
import EmptyState from '@/components/ui/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/lib/auth';
import { tenantsApi } from '@/lib/api';
import { Tenant } from '@/types';
import { formatDate } from '@/lib/utils';
import { Building2, Plus, Pencil, Trash2, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

const PLANS = ['STARTER', 'PRO', 'ENTERPRISE'];
const STATUSES = ['ACTIVE', 'SUSPENDED', 'CANCELLED'];

const initialForm = {
  companyName: '',
  ice: '',
  address: '',
  phone: '',
  email: '',
  subscriptionPlan: 'STARTER',
  subscriptionStatus: 'ACTIVE',
  adminName: '',
  adminEmail: '',
  adminPassword: '',
};

export default function TenantsPage() {
  const { token } = useAuth();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Tenant | null>(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Tenant | null>(null);

  const fetchTenants = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await tenantsApi.getAll(token, page, 10, search || '');
      setTenants(res.data);
      setTotalPages(res.pagination?.totalPages ?? 1);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, page, search]);

  useEffect(() => {
    fetchTenants();
  }, [fetchTenants]);

  const openCreate = () => {
    setEditing(null);
    setForm(initialForm);
    setModalOpen(true);
  };

  const openEdit = (t: Tenant) => {
    setEditing(t);
    setForm({
      companyName: t.companyName,
      ice: t.ice || '',
      address: t.address || '',
      phone: t.phone || '',
      email: t.email || '',
      subscriptionPlan: t.subscriptionPlan,
      subscriptionStatus: t.subscriptionStatus,
      adminName: '',
      adminEmail: '',
      adminPassword: '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      if (editing) {
        const { adminName, adminEmail, adminPassword, ...updateData } = form;
        await tenantsApi.update(token, editing.id, updateData);
        toast.success('Tenant mis à jour');
      } else {
        await tenantsApi.create(token, form);
        toast.success('Tenant créé avec succès');
      }
      setModalOpen(false);
      fetchTenants();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!token || !deleteTarget) return;
    try {
      await tenantsApi.delete(token, deleteTarget.id);
      toast.success('Tenant supprimé');
      setDeleteTarget(null);
      fetchTenants();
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Tenants</h1>
            <p className="text-gray-500 mt-1">Gestion des entreprises abonnées</p>
          </div>
          <button onClick={openCreate} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> Nouveau Tenant
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <SearchBar value={search} onChange={(val) => { setSearch(val); setPage(1); }} placeholder="Rechercher un tenant..." />
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : tenants.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="Aucun tenant"
            description="Créez votre premier tenant pour commencer."
            action={<button onClick={openCreate} className="btn-primary">Créer un tenant</button>}
          />
        ) : (
          <>
            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Entreprise</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">ICE</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Téléphone</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Plan</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Statut</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Créé le</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map((t) => (
                    <tr key={t.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-900">{t.companyName}</td>
                      <td className="py-3 px-4 text-gray-600">{t.ice || '—'}</td>
                      <td className="py-3 px-4 text-gray-600">{t.phone || '—'}</td>
                      <td className="py-3 px-4"><Badge text={t.subscriptionPlan} /></td>
                      <td className="py-3 px-4"><Badge text={t.subscriptionStatus} /></td>
                      <td className="py-3 px-4 text-gray-600">{formatDate(t.createdAt)}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/admin/tenants/${t.id}`} className="p-1.5 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-primary-50">
                            <Eye size={16} />
                          </Link>
                          <button onClick={() => openEdit(t)} className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50">
                            <Pencil size={16} />
                          </button>
                          <button onClick={() => setDeleteTarget(t)} className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Modifier le Tenant' : 'Nouveau Tenant'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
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
                {PLANS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Statut</label>
              <select name="subscriptionStatus" value={form.subscriptionStatus} onChange={onChange} className="input">
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Admin user fields - only for creation */}
          {!editing && (
            <>
              <hr />
              <h3 className="font-semibold text-gray-800">Administrateur du Tenant</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Nom complet *</label>
                  <input name="adminName" value={form.adminName} onChange={onChange} className="input" required />
                </div>
                <div>
                  <label className="label">Email *</label>
                  <input name="adminEmail" type="email" value={form.adminEmail} onChange={onChange} className="input" required />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Mot de passe *</label>
                  <input name="adminPassword" type="password" value={form.adminPassword} onChange={onChange} className="input" required minLength={6} />
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Annuler</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Enregistrement...' : editing ? 'Mettre à jour' : 'Créer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Supprimer le tenant"
        message={`Voulez-vous vraiment supprimer "${deleteTarget?.companyName}" ? Cette action supprimera toutes les données associées.`}
      />
    </DashboardLayout>
  );
}
