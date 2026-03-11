'use client';

import { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import SearchBar from '@/components/ui/SearchBar';
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/lib/auth';
import { expensesApi, projectsApi } from '@/lib/api';
import { Expense, Project } from '@/types';
import { formatCurrency, formatDate, formatDateInput } from '@/lib/utils';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const EXPENSE_CATEGORIES = [
  'Matériaux', 'Main d\'oeuvre', 'Équipement', 'Transport',
  'Administration', 'Juridique', 'Marketing', 'Autre',
];

export default function ExpensesPage() {
  const { token } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    projectId: '',
    title: '',
    amount: 0,
    category: EXPENSE_CATEGORIES[0],
    expenseDate: new Date().toISOString().split('T')[0],
  });

  const fetchExpenses = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await expensesApi.getAll(token, page, 10, search, filterProject);
      setExpenses(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  }, [token, page, search, filterProject]);

  const fetchProjects = useCallback(async () => {
    if (!token) return;
    try {
      const res = await projectsApi.getAll(token, 1, 100);
      setProjects(res.data);
    } catch {}
  }, [token]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);
  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const openCreate = () => {
    setEditingExpense(null);
    setForm({ projectId: projects[0]?.id || '', title: '', amount: 0, category: EXPENSE_CATEGORIES[0], expenseDate: new Date().toISOString().split('T')[0] });
    setShowModal(true);
  };

  const openEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setForm({ projectId: expense.projectId, title: expense.title, amount: expense.amount, category: expense.category, expenseDate: formatDateInput(expense.expenseDate) });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      if (editingExpense) {
        const { projectId, ...updateData } = form;
        await expensesApi.update(token, editingExpense.id, updateData);
        toast.success('Dépense mise à jour');
      } else {
        await expensesApi.create(token, form);
        toast.success('Dépense créée');
      }
      setShowModal(false);
      fetchExpenses();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!token || !deleteId) return;
    setDeleting(true);
    try {
      await expensesApi.delete(token, deleteId);
      toast.success('Dépense supprimée');
      setDeleteId(null);
      fetchExpenses();
    } catch (err: any) { toast.error(err.message); }
    finally { setDeleting(false); }
  };

  return (
    <DashboardLayout requiredRoles={['TENANT_ADMIN', 'FINANCE']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dépenses</h1>
            <p className="text-gray-500 mt-1">Suivez les dépenses par projet</p>
          </div>
          <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4 mr-2" /> Nouvelle Dépense</button>
        </div>

        <div className="card">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="flex-1">
              <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Rechercher une dépense..." />
            </div>
            <select className="input w-auto" value={filterProject} onChange={(e) => { setFilterProject(e.target.value); setPage(1); }}>
              <option value="">Tous les projets</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
          ) : expenses.length === 0 ? (
            <EmptyState title="Aucune dépense" description="Enregistrez votre première dépense" action={<button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4 mr-2" /> Ajouter</button>} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Titre</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Projet</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Catégorie</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Montant</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Date</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.map((exp) => (
                      <tr key={exp.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium text-gray-900">{exp.title}</td>
                        <td className="py-3 px-4 text-gray-600">{exp.project?.name}</td>
                        <td className="py-3 px-4"><span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800">{exp.category}</span></td>
                        <td className="py-3 px-4 text-red-600 font-semibold">{formatCurrency(exp.amount)}</td>
                        <td className="py-3 px-4 text-gray-600">{formatDate(exp.expenseDate)}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => openEdit(exp)} className="p-1.5 rounded-lg hover:bg-gray-100"><Pencil className="w-4 h-4 text-gray-500" /></button>
                            <button onClick={() => setDeleteId(exp.id)} className="p-1.5 rounded-lg hover:bg-red-50"><Trash2 className="w-4 h-4 text-red-500" /></button>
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingExpense ? 'Modifier la dépense' : 'Nouvelle dépense'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingExpense && (
            <div>
              <label className="label">Projet</label>
              <select className="input" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} required>
                <option value="">Sélectionner un projet</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}
          <div><label className="label">Titre</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Montant (MAD)</label>
              <input type="number" step="0.01" className="input" value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} required />
            </div>
            <div>
              <label className="label">Catégorie</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {EXPENSE_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
          </div>
          <div><label className="label">Date</label><input type="date" className="input" value={form.expenseDate} onChange={(e) => setForm({ ...form, expenseDate: e.target.value })} required /></div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Enregistrement...' : editingExpense ? 'Modifier' : 'Créer'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Supprimer la dépense" message="Êtes-vous sûr de vouloir supprimer cette dépense ?" isLoading={deleting} />
    </DashboardLayout>
  );
}
