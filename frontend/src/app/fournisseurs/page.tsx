'use client';

import { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import SearchBar from '@/components/ui/SearchBar';
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/lib/auth';
import { fournisseursApi } from '@/lib/api';
import { Fournisseur } from '@/types';
import { formatDate } from '@/lib/utils';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function FournisseursPage() {
  const { token } = useAuth();
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingFournisseur, setEditingFournisseur] = useState<Fournisseur | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });

  const fetchFournisseurs = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fournisseursApi.getAll(token, page, 10, search);
      setFournisseurs(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, page, search]);

  useEffect(() => {
    fetchFournisseurs();
  }, [fetchFournisseurs]);

  const openCreate = () => {
    setEditingFournisseur(null);
    setForm({ name: '', phone: '', email: '', address: '' });
    setShowModal(true);
  };

  const openEdit = (fournisseur: Fournisseur) => {
    setEditingFournisseur(fournisseur);
    setForm({
      name: fournisseur.name,
      phone: fournisseur.phone || '',
      email: fournisseur.email || '',
      address: fournisseur.address || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      if (editingFournisseur) {
        await fournisseursApi.update(token, editingFournisseur.id, form);
        toast.success('Fournisseur mis à jour');
      } else {
        await fournisseursApi.create(token, form);
        toast.success('Fournisseur créé');
      }
      setShowModal(false);
      fetchFournisseurs();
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
      await fournisseursApi.delete(token, deleteId);
      toast.success('Fournisseur supprimé');
      setDeleteId(null);
      fetchFournisseurs();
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
            <h1 className="text-2xl font-bold text-gray-900">Fournisseurs</h1>
            <p className="text-gray-500 mt-1">Gerez vos fournisseurs au meme endroit</p>
          </div>
          <button onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4 mr-2" /> Ajouter un fournisseur
          </button>
        </div>

        <div className="card">
          <div className="mb-4 max-w-md">
            <SearchBar value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Rechercher un fournisseur..." />
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
            </div>
          ) : fournisseurs.length === 0 ? (
            <EmptyState title="Aucun fournisseur" description="Creez votre premier fournisseur" />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Nom</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Email</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Telephone</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Adresse</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Cree le</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fournisseurs.map((fournisseur) => (
                      <tr key={fournisseur.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium text-gray-900">{fournisseur.name}</td>
                        <td className="py-3 px-4 text-gray-700">{fournisseur.email || '-'}</td>
                        <td className="py-3 px-4 text-gray-700">{fournisseur.phone || '-'}</td>
                        <td className="py-3 px-4 text-gray-700">{fournisseur.address || '-'}</td>
                        <td className="py-3 px-4 text-gray-700">{formatDate(fournisseur.createdAt)}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => openEdit(fournisseur)} className="p-1.5 rounded-lg hover:bg-gray-100">
                              <Pencil className="w-4 h-4 text-gray-500" />
                            </button>
                            <button onClick={() => setDeleteId(fournisseur.id)} className="p-1.5 rounded-lg hover:bg-red-50">
                              <Trash2 className="w-4 h-4 text-red-500" />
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
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingFournisseur ? 'Modifier le fournisseur' : 'Ajouter un fournisseur'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nom *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Téléphone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Adresse</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div className="flex gap-2 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">
              Annuler
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Supprimer le fournisseur"
        message="Êtes-vous sûr de vouloir supprimer ce fournisseur ?"
        onConfirm={handleDelete}
        isLoading={deleting}
      />
    </DashboardLayout>
  );
}
