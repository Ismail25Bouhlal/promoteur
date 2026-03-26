'use client';

import { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import SearchBar from '@/components/ui/SearchBar';
import Pagination from '@/components/ui/Pagination';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/lib/auth';
import { projectsApi, storesApi } from '@/lib/api';
import { Project, Store } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function StoresPage() {
  const { token, user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'TENANT_ADMIN';
  const [stores, setStores] = useState<Store[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editingStore, setEditingStore] = useState<Store | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    projectId: '',
    number: '',
    floor: 0,
    surface: 0,
    price: 0,
    status: 'AVAILABLE',
  });

  const fetchStores = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await storesApi.getAll(token, page, 10, search, filterProject, filterStatus);
      setStores(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, page, search, filterProject, filterStatus]);

  const fetchProjects = useCallback(async () => {
    if (!token) return;
    try {
      const res = await projectsApi.getAll(token, 1, 100);
      const storeProjects = (res.data as Project[]).filter((p) => p.projectType === 'STORES' || p.projectType === 'MIXED');
      setProjects(storeProjects);
    } catch {
      // silent fail
    }
  }, [token]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const openCreate = () => {
    setEditingStore(null);
    setForm({ projectId: projects[0]?.id || '', number: '', floor: 0, surface: 0, price: 0, status: 'AVAILABLE' });
    setShowModal(true);
  };

  const openEdit = (store: Store) => {
    setEditingStore(store);
    setForm({
      projectId: store.projectId,
      number: store.number,
      floor: store.floor,
      surface: store.surface,
      price: store.price,
      status: store.status,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      if (editingStore) {
        await storesApi.update(token, editingStore.id, {
          number: form.number,
          floor: form.floor,
          surface: form.surface,
          price: form.price,
          status: form.status,
        });
        toast.success('Commerce mis a jour');
      } else {
        await storesApi.create(token, form);
        toast.success('Commerce cree');
      }
      setShowModal(false);
      fetchStores();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!token || !deleteId) return;
    setDeleting(true);
    try {
      await storesApi.delete(token, deleteId);
      toast.success('Commerce supprime');
      setDeleteId(null);
      fetchStores();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout requiredRoles={['TENANT_ADMIN', 'COMMERCIAL']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Commerces</h1>
            <p className="text-gray-500 mt-1">Gerez vos locaux commerciaux par projet</p>
          </div>
          {isAdmin && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="w-4 h-4 mr-2" /> Nouveau Commerce
            </button>
          )}
        </div>

        <div className="card">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="flex-1">
              <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Rechercher par numero..." />
            </div>
            <select className="input w-auto" value={filterProject} onChange={(e) => { setFilterProject(e.target.value); setPage(1); }}>
              <option value="">Tous les projets</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="input w-auto" value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}>
              <option value="">Tous les statuts</option>
              <option value="AVAILABLE">Disponible</option>
              <option value="RESERVED">Reserve</option>
              <option value="SOLD">Vendu</option>
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : stores.length === 0 ? (
            <EmptyState
              title="Aucun commerce"
              description={isAdmin ? 'Ajoutez des commerces a vos projets stores/mixte' : 'Aucun commerce trouve'}
              action={isAdmin ? <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4 mr-2" /> Ajouter</button> : undefined}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">N°</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Projet</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Etage</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Surface</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Prix</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Statut</th>
                      {isAdmin && <th className="text-right py-3 px-4 font-semibold text-gray-600">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {stores.map((store) => (
                      <tr key={store.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium text-gray-900">{store.number}</td>
                        <td className="py-3 px-4 text-gray-600">{store.project?.name}</td>
                        <td className="py-3 px-4 text-gray-600">{store.floor}</td>
                        <td className="py-3 px-4 text-gray-600">{store.surface} m²</td>
                        <td className="py-3 px-4 text-gray-900 font-medium">{formatCurrency(store.price)}</td>
                        <td className="py-3 px-4"><Badge text={store.status} /></td>
                        {isAdmin && (
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => openEdit(store)} className="p-1.5 rounded-lg hover:bg-gray-100"><Pencil className="w-4 h-4 text-gray-500" /></button>
                              <button onClick={() => setDeleteId(store.id)} className="p-1.5 rounded-lg hover:bg-red-50"><Trash2 className="w-4 h-4 text-red-500" /></button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingStore ? 'Modifier le commerce' : 'Nouveau commerce'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingStore && (
            <div>
              <label className="label">Projet</label>
              <select className="input" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} required>
                <option value="">Selectionner un projet</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Numero</label>
              <input className="input" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} required />
            </div>
            <div>
              <label className="label">Etage</label>
              <input type="number" className="input" value={form.floor} onChange={(e) => setForm({ ...form, floor: parseInt(e.target.value) || 0 })} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Surface (m²)</label>
              <input type="number" step="0.01" className="input" value={form.surface} onChange={(e) => setForm({ ...form, surface: parseFloat(e.target.value) || 0 })} required />
            </div>
            <div>
              <label className="label">Prix (MAD)</label>
              <input type="number" step="0.01" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} required />
            </div>
          </div>
          {editingStore && (
            <div>
              <label className="label">Statut</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="AVAILABLE">Disponible</option>
                <option value="RESERVED">Reserve</option>
                <option value="SOLD">Vendu</option>
              </select>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Enregistrement...' : editingStore ? 'Modifier' : 'Creer'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Supprimer le commerce"
        message="Etes-vous sur de vouloir supprimer ce commerce ?"
        isLoading={deleting}
      />
    </DashboardLayout>
  );
}
