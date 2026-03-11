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
import { apartmentsApi, projectsApi } from '@/lib/api';
import { Apartment, Project } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ApartmentsPage() {
  const { token, user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'TENANT_ADMIN';
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editingApt, setEditingApt] = useState<Apartment | null>(null);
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

  const fetchApartments = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apartmentsApi.getAll(token, page, 10, search, filterProject, filterStatus);
      setApartments(res.data);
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
      setProjects(res.data);
    } catch {}
  }, [token]);

  useEffect(() => {
    fetchApartments();
  }, [fetchApartments]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const openCreate = () => {
    setEditingApt(null);
    setForm({ projectId: projects[0]?.id || '', number: '', floor: 0, surface: 0, price: 0, status: 'AVAILABLE' });
    setShowModal(true);
  };

  const openEdit = (apt: Apartment) => {
    setEditingApt(apt);
    setForm({ projectId: apt.projectId, number: apt.number, floor: apt.floor, surface: apt.surface, price: apt.price, status: apt.status });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      if (editingApt) {
        await apartmentsApi.update(token, editingApt.id, { number: form.number, floor: form.floor, surface: form.surface, price: form.price, status: form.status });
        toast.success('Appartement mis à jour');
      } else {
        await apartmentsApi.create(token, form);
        toast.success('Appartement créé');
      }
      setShowModal(false);
      fetchApartments();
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
      await apartmentsApi.delete(token, deleteId);
      toast.success('Appartement supprimé');
      setDeleteId(null);
      fetchApartments();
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
            <h1 className="text-2xl font-bold text-gray-900">Appartements</h1>
            <p className="text-gray-500 mt-1">Gérez vos appartements par projet</p>
          </div>
          {isAdmin && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="w-4 h-4 mr-2" /> Nouvel Appartement
            </button>
          )}
        </div>

        <div className="card">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="flex-1">
              <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Rechercher par numéro..." />
            </div>
            <select className="input w-auto" value={filterProject} onChange={(e) => { setFilterProject(e.target.value); setPage(1); }}>
              <option value="">Tous les projets</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="input w-auto" value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}>
              <option value="">Tous les statuts</option>
              <option value="AVAILABLE">Disponible</option>
              <option value="RESERVED">Réservé</option>
              <option value="SOLD">Vendu</option>
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : apartments.length === 0 ? (
            <EmptyState title="Aucun appartement" description={isAdmin ? "Ajoutez des appartements à vos projets" : "Aucun appartement trouvé"} action={isAdmin ? <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4 mr-2" /> Ajouter</button> : undefined} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">N°</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Projet</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Étage</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Surface</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Prix</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Statut</th>
                      {isAdmin && <th className="text-right py-3 px-4 font-semibold text-gray-600">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {apartments.map((apt) => (
                      <tr key={apt.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium text-gray-900">{apt.number}</td>
                        <td className="py-3 px-4 text-gray-600">{apt.project?.name}</td>
                        <td className="py-3 px-4 text-gray-600">{apt.floor}</td>
                        <td className="py-3 px-4 text-gray-600">{apt.surface} m²</td>
                        <td className="py-3 px-4 text-gray-900 font-medium">{formatCurrency(apt.price)}</td>
                        <td className="py-3 px-4"><Badge text={apt.status} /></td>
                        {isAdmin && (
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => openEdit(apt)} className="p-1.5 rounded-lg hover:bg-gray-100"><Pencil className="w-4 h-4 text-gray-500" /></button>
                              <button onClick={() => setDeleteId(apt.id)} className="p-1.5 rounded-lg hover:bg-red-50"><Trash2 className="w-4 h-4 text-red-500" /></button>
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingApt ? 'Modifier l\'appartement' : 'Nouvel appartement'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingApt && (
            <div>
              <label className="label">Projet</label>
              <select className="input" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} required>
                <option value="">Sélectionner un projet</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Numéro</label>
              <input className="input" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} required />
            </div>
            <div>
              <label className="label">Étage</label>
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
          {editingApt && (
            <div>
              <label className="label">Statut</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="AVAILABLE">Disponible</option>
                <option value="RESERVED">Réservé</option>
                <option value="SOLD">Vendu</option>
              </select>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Enregistrement...' : editingApt ? 'Modifier' : 'Créer'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Supprimer l'appartement" message="Êtes-vous sûr de vouloir supprimer cet appartement ?" isLoading={deleting} />
    </DashboardLayout>
  );
}
