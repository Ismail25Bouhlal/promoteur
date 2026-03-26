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
import { apartmentsApi, projectsApi, storesApi } from '@/lib/api';
import { Apartment, Project, Store } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

type UnitType = 'APPARTEMENT' | 'COMMERCE';

interface UnitRow {
  id: string;
  unitType: UnitType;
  storeType?: 'BUREAU' | 'GARAGE';
  projectId: string;
  number: string;
  floor: number;
  surface: number;
  price: number;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  project?: { name: string };
}

export default function ApartmentsPage() {
  const { token, user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'TENANT_ADMIN';
  const [units, setUnits] = useState<UnitRow[]>([]);
  const [paginatedUnits, setPaginatedUnits] = useState<UnitRow[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editingUnit, setEditingUnit] = useState<UnitRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; unitType: UnitType } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    unitType: 'APPARTEMENT' as UnitType,
    storeType: 'BUREAU' as 'BUREAU' | 'GARAGE',
    projectId: '',
    number: '',
    floor: 0,
    surface: 0,
    price: 0,
    status: 'AVAILABLE',
  });

  const pageSize = 10;

  const fetchUnits = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [apartmentsRes, storesRes] = await Promise.all([
        apartmentsApi.getAll(token, 1, 1000, search, filterProject, filterStatus),
        storesApi.getAll(token, 1, 1000, search, filterProject, filterStatus),
      ]);

      const apartmentRows: UnitRow[] = (apartmentsRes.data as Apartment[]).map((apt) => ({
        id: apt.id,
        unitType: 'APPARTEMENT',
        projectId: apt.projectId,
        number: apt.number,
        floor: apt.floor,
        surface: apt.surface,
        price: apt.price,
        status: apt.status,
        project: apt.project,
      }));

      const storeRows: UnitRow[] = (storesRes.data as Store[]).map((store) => ({
        id: store.id,
        unitType: 'COMMERCE',
        storeType: store.storeType,
        projectId: store.projectId,
        number: store.number,
        floor: store.floor,
        surface: store.surface,
        price: store.price,
        status: store.status,
        project: store.project,
      }));

      const merged = [...apartmentRows, ...storeRows].sort((a, b) => a.number.localeCompare(b.number));
      setUnits(merged);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, search, filterProject, filterStatus]);

  useEffect(() => {
    const total = units.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    setTotalPages(pages);

    const safePage = Math.min(page, pages);
    if (safePage !== page) {
      setPage(safePage);
      return;
    }

    const start = (safePage - 1) * pageSize;
    const end = start + pageSize;
    setPaginatedUnits(units.slice(start, end));
  }, [units, page]);

  const fetchProjects = useCallback(async () => {
    if (!token) return;
    try {
      const res = await projectsApi.getAll(token, 1, 100);
      setProjects(res.data);
    } catch {}
  }, [token]);

  useEffect(() => {
    fetchUnits();
  }, [fetchUnits]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const openCreate = () => {
    setEditingUnit(null);
    setForm({ unitType: 'APPARTEMENT', storeType: 'BUREAU', projectId: projects[0]?.id || '', number: '', floor: 0, surface: 0, price: 0, status: 'AVAILABLE' });
    setShowModal(true);
  };

  const openEdit = (unit: UnitRow) => {
    setEditingUnit(unit);
    setForm({
      unitType: unit.unitType,
      storeType: unit.storeType || 'BUREAU',
      projectId: unit.projectId,
      number: unit.number,
      floor: unit.floor,
      surface: unit.surface,
      price: unit.price,
      status: unit.status,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      if (editingUnit) {
        if (form.unitType === 'APPARTEMENT') {
          await apartmentsApi.update(token, editingUnit.id, { number: form.number, floor: form.floor, surface: form.surface, price: form.price, status: form.status });
          toast.success('Appartement mis a jour');
        } else {
          await storesApi.update(token, editingUnit.id, { number: form.number, storeType: form.storeType, floor: form.floor, surface: form.surface, price: form.price, status: form.status });
          toast.success('Commerce mis a jour');
        }
      } else {
        const createData = { projectId: form.projectId, number: form.number, floor: form.floor, surface: form.surface, price: form.price, status: form.status };
        if (form.unitType === 'APPARTEMENT') {
          await apartmentsApi.create(token, createData);
          toast.success('Appartement cree');
        } else {
          await storesApi.create(token, { ...createData, storeType: form.storeType });
          toast.success('Commerce cree');
        }
      }
      setShowModal(false);
      fetchUnits();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.unitType === 'APPARTEMENT') {
        await apartmentsApi.delete(token, deleteTarget.id);
        toast.success('Appartement supprime');
      } else {
        await storesApi.delete(token, deleteTarget.id);
        toast.success('Commerce supprime');
      }
      setDeleteTarget(null);
      fetchUnits();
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
            <h1 className="text-2xl font-bold text-gray-900">Biens</h1>
            <p className="text-gray-500 mt-1">Gerez appartements et commerces au meme endroit</p>
          </div>
          {isAdmin && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="w-4 h-4 mr-2" /> Nouveau bien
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
          ) : paginatedUnits.length === 0 ? (
            <EmptyState title="Aucun bien" description={isAdmin ? 'Ajoutez des appartements ou commerces a vos projets' : 'Aucun bien trouve'} action={isAdmin ? <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4 mr-2" /> Ajouter</button> : undefined} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Type</th>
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
                    {paginatedUnits.map((unit) => (
                      <tr key={`${unit.unitType}-${unit.id}`} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${unit.unitType === 'COMMERCE' ? 'bg-indigo-100 text-indigo-800' : 'bg-emerald-100 text-emerald-800'}`}>
                            {unit.unitType === 'COMMERCE' ? `Commerce (${unit.storeType === 'GARAGE' ? 'Garage' : 'Bureau'})` : 'Appartement'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-gray-900">{unit.number}</td>
                        <td className="py-3 px-4 text-gray-600">{unit.project?.name}</td>
                        <td className="py-3 px-4 text-gray-600">{unit.floor}</td>
                        <td className="py-3 px-4 text-gray-600">{unit.surface} m²</td>
                        <td className="py-3 px-4 text-gray-900 font-medium">{formatCurrency(unit.price)}</td>
                        <td className="py-3 px-4"><Badge text={unit.status} /></td>
                        {isAdmin && (
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => openEdit(unit)} className="p-1.5 rounded-lg hover:bg-gray-100"><Pencil className="w-4 h-4 text-gray-500" /></button>
                              <button onClick={() => setDeleteTarget({ id: unit.id, unitType: unit.unitType })} className="p-1.5 rounded-lg hover:bg-red-50"><Trash2 className="w-4 h-4 text-red-500" /></button>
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingUnit ? 'Modifier le bien' : 'Nouveau bien'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingUnit && (
            <div>
              <label className="label">Type</label>
              <select
                className="input"
                value={form.unitType}
                onChange={(e) => {
                  const nextType = e.target.value as UnitType;
                  setForm({
                    ...form,
                    unitType: nextType,
                    storeType: nextType === 'COMMERCE' ? form.storeType : 'BUREAU',
                  });
                }}
              >
                <option value="APPARTEMENT">Appartement</option>
                <option value="COMMERCE">Commerce</option>
              </select>
            </div>
          )}
          {(form.unitType === 'COMMERCE' || editingUnit?.unitType === 'COMMERCE') && (
            <div>
              <label className="label">Type de commerce</label>
              <select className="input" value={form.storeType} onChange={(e) => setForm({ ...form, storeType: e.target.value as 'BUREAU' | 'GARAGE' })}>
                <option value="BUREAU">Bureau</option>
                <option value="GARAGE">Garage</option>
              </select>
            </div>
          )}
          {!editingUnit && (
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
          {editingUnit && (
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
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Enregistrement...' : editingUnit ? 'Modifier' : 'Creer'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} title="Supprimer le bien" message="Etes-vous sur de vouloir supprimer ce bien ?" isLoading={deleting} />
    </DashboardLayout>
  );
}
