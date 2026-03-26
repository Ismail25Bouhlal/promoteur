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
import { projectsApi } from '@/lib/api';
import { Project } from '@/types';
import { formatDate, formatDateInput } from '@/lib/utils';
import { Plus, Pencil, Trash2, UserPlus, X, Users } from 'lucide-react';
import toast from 'react-hot-toast';

interface AssignableUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function ProjectsPage() {
  const { token, user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'TENANT_ADMIN';

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Assignment state
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignProject, setAssignProject] = useState<Project | null>(null);
  const [assignableUsers, setAssignableUsers] = useState<AssignableUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [assigning, setAssigning] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: '',
    description: '',
    projectType: 'APARTMENTS',
    status: 'PLANNING',
    startDate: new Date().toISOString().split('T')[0],
    floors: 1,
    appartsPerFloor: 1,
    apartmentSurface: 60,
  });

  const fetchProjects = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await projectsApi.getAll(token, page, 10, search);
      setProjects(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, page, search]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const openCreate = () => {
    setEditingProject(null);
    setForm({ name: '', description: '', projectType: 'APARTMENTS', status: 'PLANNING', startDate: new Date().toISOString().split('T')[0], floors: 1, appartsPerFloor: 1, apartmentSurface: 60 });
    setShowModal(true);
  };

  const openEdit = (project: Project) => {
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description || '',
      projectType: project.projectType || 'APARTMENTS',
      status: project.status,
      startDate: formatDateInput(project.startDate),
      floors: 1,
      appartsPerFloor: 1,
      apartmentSurface: 60,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      if (editingProject) {
        const { floors, appartsPerFloor, apartmentSurface, ...updateData } = form;
        await projectsApi.update(token, editingProject.id, updateData);
        toast.success('Projet mis à jour');
      } else {
        const shouldCreateApartments = form.projectType === 'APARTMENTS' || form.projectType === 'MIXED';
        await projectsApi.create(token, {
          ...form,
          floors: shouldCreateApartments ? form.floors : undefined,
          appartsPerFloor: shouldCreateApartments ? form.appartsPerFloor : undefined,
          apartmentSurface: shouldCreateApartments ? form.apartmentSurface : undefined,
        });
        toast.success('Projet créé');
      }
      setShowModal(false);
      fetchProjects();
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
      await projectsApi.delete(token, deleteId);
      toast.success('Projet supprimé');
      setDeleteId(null);
      fetchProjects();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  // ─── Assignment handlers ────────────────────────────────
  const openAssignModal = async (project: Project) => {
    if (!token) return;
    setAssignProject(project);
    setShowAssignModal(true);
    setLoadingUsers(true);
    try {
      const res = await projectsApi.getAssignableUsers(token);
      setAssignableUsers(res.data);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleAssign = async (userId: string) => {
    if (!token || !assignProject) return;
    setAssigning(true);
    try {
      await projectsApi.assignUser(token, assignProject.id, userId);
      toast.success('Utilisateur assigné avec succès');
      // Refresh project data
      const res = await projectsApi.getAll(token, page, 10, search);
      setProjects(res.data);
      // Update the assignProject with fresh data
      const updated = res.data.find((p: Project) => p.id === assignProject.id);
      if (updated) setAssignProject(updated);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setAssigning(false);
    }
  };

  const handleUnassign = async (userId: string) => {
    if (!token || !assignProject) return;
    setAssigning(true);
    try {
      await projectsApi.unassignUser(token, assignProject.id, userId);
      toast.success('Utilisateur retiré du projet');
      const res = await projectsApi.getAll(token, page, 10, search);
      setProjects(res.data);
      const updated = res.data.find((p: Project) => p.id === assignProject.id);
      if (updated) setAssignProject(updated);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setAssigning(false);
    }
  };

  const isUserAssigned = (userId: string) => {
    return assignProject?.assignments?.some((a) => a.userId === userId) || false;
  };

  const getRoleBadge = (role: string) => {
    if (role === 'COMMERCIAL') return 'bg-green-50 text-green-700 border-green-200';
    if (role === 'FINANCE') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-gray-50 text-gray-700 border-gray-200';
  };

  const getRoleLabel = (role: string) => {
    if (role === 'COMMERCIAL') return 'Commercial';
    if (role === 'FINANCE') return 'Finance';
    return role;
  };

  const getProjectTypeLabel = (projectType: string) => {
    if (projectType === 'APARTMENTS') return 'Appartements';
    if (projectType === 'STORES') return 'Commerces';
    if (projectType === 'MIXED') return 'Mixte';
    return projectType;
  };

  return (
    <DashboardLayout requiredRoles={['TENANT_ADMIN', 'COMMERCIAL']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Projets</h1>
            <p className="text-gray-500 mt-1">Gérez vos projets immobiliers</p>
          </div>
          {isAdmin && (
            <button onClick={openCreate} className="btn-primary">
              <Plus className="w-4 h-4 mr-2" /> Nouveau Projet
            </button>
          )}
        </div>

        <div className="card">
          <div className="mb-4">
            <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Rechercher un projet..." />
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : projects.length === 0 ? (
            <EmptyState
              title="Aucun projet"
              description="Commencez par créer votre premier projet immobilier"
              action={isAdmin ? <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4 mr-2" /> Créer un projet</button> : undefined}
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Nom</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Type</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Statut</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Date début</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Équipe</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Appts</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Commerces</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Dépenses</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((p) => (
                      <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4">
                          <p className="font-medium text-gray-900">{p.name}</p>
                          {p.description && <p className="text-xs text-gray-500 mt-0.5">{p.description}</p>}
                        </td>
                        <td className="py-3 px-4 text-gray-600">{getProjectTypeLabel(p.projectType)}</td>
                        <td className="py-3 px-4"><Badge text={p.status} /></td>
                        <td className="py-3 px-4 text-gray-600">{formatDate(p.startDate)}</td>
                        <td className="py-3 px-4">
                          {p.assignments && p.assignments.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {p.assignments.map((a) => (
                                <span
                                  key={a.id}
                                  className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getRoleBadge(a.role)}`}
                                  title={`${a.user.name} (${a.user.email})`}
                                >
                                  {a.user.name.split(' ')[0]}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">Non assigné</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-gray-600">{p._count?.apartments ?? 0}</td>
                        <td className="py-3 px-4 text-gray-600">{p._count?.stores ?? 0}</td>
                        <td className="py-3 px-4 text-gray-600">{p._count?.expenses ?? 0}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            {isAdmin && (
                              <button
                                onClick={() => openAssignModal(p)}
                                className="p-1.5 rounded-lg hover:bg-purple-50 transition-colors"
                                title="Gérer les assignations"
                              >
                                <Users className="w-4 h-4 text-purple-500" />
                              </button>
                            )}
                            {isAdmin && (
                              <>
                                <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-gray-100">
                                  <Pencil className="w-4 h-4 text-gray-500" />
                                </button>
                                <button onClick={() => setDeleteId(p.id)} className="p-1.5 rounded-lg hover:bg-red-50">
                                  <Trash2 className="w-4 h-4 text-red-500" />
                                </button>
                              </>
                            )}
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
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingProject ? 'Modifier le projet' : 'Nouveau projet'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Nom du projet</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div>
            <label className="label">Type du projet</label>
            <select className="input" value={form.projectType} onChange={(e) => setForm({ ...form, projectType: e.target.value })}>
              <option value="APARTMENTS">Appartements</option>
              <option value="STORES">Commerces</option>
              <option value="MIXED">Mixte (Appartements + Commerces)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Statut</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="PLANNING">Planification</option>
                <option value="IN_PROGRESS">En cours</option>
                <option value="COMPLETED">Terminé</option>
                <option value="CANCELLED">Annulé</option>
              </select>
            </div>
            <div>
              <label className="label">Date de début</label>
              <input type="date" className="input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
            </div>
          </div>
          {!editingProject && (form.projectType === 'APARTMENTS' || form.projectType === 'MIXED') && (
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="label">Nombre d&apos;étages</label>
                <input
                  type="number"
                  className="input"
                  min={1}
                  value={form.floors}
                  onChange={(e) => setForm({ ...form, floors: parseInt(e.target.value) || 1 })}
                  required
                />
              </div>
              <div>
                <label className="label">Appartements par étage</label>
                <input
                  type="number"
                  className="input"
                  min={1}
                  value={form.appartsPerFloor}
                  onChange={(e) => setForm({ ...form, appartsPerFloor: parseInt(e.target.value) || 1 })}
                  required
                />
              </div>
              <div>
                <label className="label">Surface par appart (m²)</label>
                <input
                  type="number"
                  step="0.01"
                  className="input"
                  min={1}
                  value={form.apartmentSurface}
                  onChange={(e) => setForm({ ...form, apartmentSurface: parseFloat(e.target.value) || 1 })}
                  required
                />
              </div>
            </div>
          )}
          {!editingProject && (form.projectType === 'APARTMENTS' || form.projectType === 'MIXED') && form.floors > 0 && form.appartsPerFloor > 0 && (
            <p className="text-sm text-gray-500">
              <span className="font-medium text-primary-600">{form.floors * form.appartsPerFloor}</span> appartements seront créés automatiquement
            </p>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Enregistrement...' : editingProject ? 'Modifier' : 'Créer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assignment Modal */}
      <Modal
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        title={`Équipe du projet : ${assignProject?.name || ''}`}
      >
        <div className="space-y-6">
          {/* Currently assigned */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Membres assignés
            </h3>
            {assignProject?.assignments && assignProject.assignments.length > 0 ? (
              <div className="space-y-2">
                {assignProject.assignments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-bold text-primary-700">
                          {a.user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{a.user.name}</p>
                        <p className="text-xs text-gray-500">{a.user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getRoleBadge(a.role)}`}>
                        {getRoleLabel(a.role)}
                      </span>
                      <button
                        onClick={() => handleUnassign(a.userId)}
                        disabled={assigning}
                        className="p-1 rounded hover:bg-red-100 text-red-500 transition-colors disabled:opacity-50"
                        title="Retirer du projet"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 italic p-3 bg-gray-50 rounded-lg text-center">
                Aucun membre assigné à ce projet
              </p>
            )}
          </div>

          {/* Available users to assign */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              Ajouter un membre
            </h3>
            {loadingUsers ? (
              <div className="flex justify-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" />
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {assignableUsers.filter((u) => !isUserAssigned(u.id)).length === 0 ? (
                  <p className="text-sm text-gray-400 italic p-3 bg-gray-50 rounded-lg text-center">
                    Tous les utilisateurs sont déjà assignés
                  </p>
                ) : (
                  assignableUsers
                    .filter((u) => !isUserAssigned(u.id))
                    .map((u) => (
                      <div key={u.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50/30 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                            <span className="text-xs font-bold text-gray-500">
                              {u.name.split(' ').map((n) => n[0]).join('').toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{u.name}</p>
                            <p className="text-xs text-gray-500">{u.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getRoleBadge(u.role)}`}>
                            {getRoleLabel(u.role)}
                          </span>
                          <button
                            onClick={() => handleAssign(u.id)}
                            disabled={assigning}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-600 text-white text-xs font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
                          >
                            <UserPlus className="w-3 h-3" />
                            Assigner
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Supprimer le projet"
        message="Êtes-vous sûr de vouloir supprimer ce projet ? Cette action supprimera également tous les appartements et dépenses associés."
        isLoading={deleting}
      />
    </DashboardLayout>
  );
}
