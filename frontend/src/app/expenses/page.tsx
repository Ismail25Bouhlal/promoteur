'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import SearchBar from '@/components/ui/SearchBar';
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/lib/auth';
import { expensesApi, projectsApi, fournisseursApi } from '@/lib/api';
import { Expense, Project, Fournisseur } from '@/types';
import { formatCurrency, formatDate, formatDateInput } from '@/lib/utils';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const EXPENSE_CATEGORIES = [
  'Materiaux', 'Main d\'oeuvre', 'Equipement', 'Transport',
  'Administration', 'Juridique', 'Marketing', 'Marchandise', 'Autre',
];

export default function ExpensesPage() {
  const { token } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([]);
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
    paidAmount: 0,
    category: EXPENSE_CATEGORIES[0],
    paymentMethod: 'ESPECE' as 'ESPECE' | 'CHEQUE',
    chequeNumber: '',
    chequeDueDate: '',
    fournisseurId: '',
    expenseDate: new Date().toISOString().split('T')[0],
  });

  const fetchExpenses = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await expensesApi.getAll(token, page, 10, search, filterProject);
      setExpenses(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, page, search, filterProject]);

  const fetchProjects = useCallback(async () => {
    if (!token) return;
    try {
      const res = await projectsApi.getAll(token, 1, 100);
      setProjects(res.data);
    } catch {}
  }, [token]);

  const fetchFournisseurs = useCallback(async () => {
    if (!token) return;
    try {
      const listRes = await fournisseursApi.listAll(token);
      if (Array.isArray(listRes.data)) {
        setFournisseurs(listRes.data);
        return;
      }

      const pagedRes = await fournisseursApi.getAll(token, 1, 500, '');
      setFournisseurs(Array.isArray(pagedRes.data) ? pagedRes.data : []);
    } catch (err: any) {
      try {
        const pagedRes = await fournisseursApi.getAll(token, 1, 500, '');
        setFournisseurs(Array.isArray(pagedRes.data) ? pagedRes.data : []);
      } catch (fallbackErr: any) {
        setFournisseurs([]);
        toast.error(fallbackErr.message || err.message || 'Impossible de charger les fournisseurs');
      }
    }
  }, [token]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);
  useEffect(() => { fetchProjects(); }, [fetchProjects]);
  useEffect(() => { fetchFournisseurs(); }, [fetchFournisseurs]);

  const openCreate = () => {
    setEditingExpense(null);
    fetchFournisseurs();
    setForm({
      projectId: projects[0]?.id || '',
      title: '',
      amount: 0,
      paidAmount: 0,
      category: EXPENSE_CATEGORIES[0],
      paymentMethod: 'ESPECE',
      chequeNumber: '',
      chequeDueDate: '',
      fournisseurId: '',
      expenseDate: new Date().toISOString().split('T')[0],
    });
    setShowModal(true);
  };

  const openEdit = (expense: Expense) => {
    setEditingExpense(expense);
    fetchFournisseurs();
    setForm({
      projectId: expense.projectId,
      title: expense.title,
      amount: expense.amount,
      paidAmount: typeof expense.paidAmount === 'number' ? expense.paidAmount : expense.amount,
      category: expense.category,
      paymentMethod: expense.paymentMethod || 'ESPECE',
      chequeNumber: expense.chequeNumber || '',
      chequeDueDate: expense.chequeDueDate ? formatDateInput(expense.chequeDueDate) : '',
      fournisseurId: expense.fournisseurId || '',
      expenseDate: formatDateInput(expense.expenseDate),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        paymentMethod: form.fournisseurId ? form.paymentMethod : undefined,
        chequeNumber: form.fournisseurId && form.paymentMethod === 'CHEQUE' ? form.chequeNumber : undefined,
        chequeDueDate: form.fournisseurId && form.paymentMethod === 'CHEQUE' ? form.chequeDueDate : undefined,
        paidAmount: form.fournisseurId ? form.paidAmount : form.amount,
        fournisseurId: form.fournisseurId || undefined,
      };

      if (editingExpense) {
        const { projectId, ...updateData } = payload;
        await expensesApi.update(token, editingExpense.id, updateData);
        toast.success('Depense mise a jour');
      } else {
        await expensesApi.create(token, payload);
        toast.success('Depense creee');
      }
      setShowModal(false);
      fetchExpenses();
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
      await expensesApi.delete(token, deleteId);
      toast.success('Depense supprimee');
      setDeleteId(null);
      fetchExpenses();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout requiredRoles={['TENANT_ADMIN', 'FINANCE']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Depenses</h1>
            <p className="text-gray-500 mt-1">Suivez les depenses par projet</p>
          </div>
          <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4 mr-2" /> Nouvelle depense</button>
        </div>

        <div className="card">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="flex-1">
              <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Rechercher une depense..." />
            </div>
            <select className="input w-auto" value={filterProject} onChange={(e) => { setFilterProject(e.target.value); setPage(1); }}>
              <option value="">Tous les projets</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
          ) : expenses.length === 0 ? (
            <EmptyState title="Aucune depense" description="Enregistrez votre premiere depense" action={<button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4 mr-2" /> Ajouter</button>} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Titre</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Projet</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Categorie</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Fournisseur</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Paiement</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Numero cheque</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Date d'echeance</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Montant</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Montant paye</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Reste a payer</th>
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
                        <td className="py-3 px-4 text-gray-600">{exp.fournisseur?.name || '-'}</td>
                        <td className="py-3 px-4 text-gray-600">{exp.paymentMethod === 'CHEQUE' ? 'Cheque' : 'Espece'}</td>
                        <td className="py-3 px-4 text-gray-600">{exp.chequeNumber || '-'}</td>
                        <td className="py-3 px-4 text-gray-600">{exp.chequeDueDate ? formatDate(exp.chequeDueDate) : '-'}</td>
                        <td className="py-3 px-4 text-red-600 font-semibold">{formatCurrency(exp.amount)}</td>
                        <td className="py-3 px-4 font-semibold text-emerald-700">
                          {formatCurrency(exp.paidAmount || 0)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-amber-700">
                          {exp.fournisseurId
                            ? formatCurrency(Math.max(exp.amount - (exp.paidAmount || 0), 0))
                            : '-'}
                        </td>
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingExpense ? 'Modifier la depense' : 'Nouvelle depense'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingExpense && (
            <div>
              <label className="label">Projet</label>
              <select className="input" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} required>
                <option value="">Selectionner un projet</option>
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
              <label className="label">Categorie</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {EXPENSE_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
          </div>
          {form.fournisseurId && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Montant paye (MAD)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={form.amount}
                  className="input"
                  value={form.paidAmount}
                  onChange={(e) => setForm({ ...form, paidAmount: parseFloat(e.target.value) || 0 })}
                  required
                />
              </div>
              <div>
                <label className="label">Reste a payer</label>
                <div className="input bg-amber-50 border-amber-200 text-amber-800 font-semibold">
                  {formatCurrency(Math.max(form.amount - form.paidAmount, 0))}
                </div>
              </div>
            </div>
          )}
          <div>
            <label className="label">Fournisseur (optionnel)</label>
            <select
              className="input"
              value={form.fournisseurId}
              onChange={(e) =>
                setForm({
                  ...form,
                  fournisseurId: e.target.value,
                  paymentMethod: e.target.value ? form.paymentMethod : 'ESPECE',
                  chequeNumber: e.target.value ? form.chequeNumber : '',
                  chequeDueDate: e.target.value ? form.chequeDueDate : '',
                })
              }
            >
              <option value="">Selectionner un fournisseur</option>
              {fournisseurs.length === 0 && <option value="" disabled>Aucun fournisseur disponible</option>}
              {fournisseurs.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Selectionnez un fournisseur si la depense est liee a un paiement fournisseur. Sinon, laissez vide et entrez le montant normalement.
            </p>
            {fournisseurs.length === 0 && (
              <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Aucun fournisseur n'est disponible pour votre societe actuelle. Ajoutez d'abord un fournisseur depuis{' '}
                <Link href="/fournisseurs" className="font-semibold underline">
                  la page Fournisseurs
                </Link>
                .
              </div>
            )}
          </div>
          {form.fournisseurId && (
            <div>
              <label className="label">Methode de paiement</label>
              <select
                className="input"
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paymentMethod: e.target.value as 'ESPECE' | 'CHEQUE',
                    chequeNumber: e.target.value === 'CHEQUE' ? form.chequeNumber : '',
                    chequeDueDate: e.target.value === 'CHEQUE' ? form.chequeDueDate : '',
                  })
                }
              >
                <option value="ESPECE">Espece</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>
          )}
          {form.fournisseurId && form.paymentMethod === 'CHEQUE' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Numero de cheque</label>
                <input
                  className="input"
                  value={form.chequeNumber}
                  onChange={(e) => setForm({ ...form, chequeNumber: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label">Date d'echeance</label>
                <input
                  type="date"
                  className="input"
                  value={form.chequeDueDate}
                  onChange={(e) => setForm({ ...form, chequeDueDate: e.target.value })}
                  required
                />
              </div>
            </div>
          )}
          <div><label className="label">Date</label><input type="date" className="input" value={form.expenseDate} onChange={(e) => setForm({ ...form, expenseDate: e.target.value })} required /></div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Enregistrement...' : editingExpense ? 'Modifier' : 'Creer'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Supprimer la depense" message="Etes-vous sur de vouloir supprimer cette depense ?" isLoading={deleting} />
    </DashboardLayout>
  );
}
