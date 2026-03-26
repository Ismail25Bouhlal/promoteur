'use client';

import { useEffect, useState, useCallback } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import SearchBar from '@/components/ui/SearchBar';
import Pagination from '@/components/ui/Pagination';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/lib/auth';
import { salesApi, apartmentsApi, storesApi, clientsApi } from '@/lib/api';
import { Sale, Apartment, Store, Client } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Plus, Trash2, CheckCircle2, Clock, ShoppingBag, Banknote, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SalesPage() {
  const { token } = useAuth();
  const [sales, setSales] = useState<Sale[]>([]);
  const [availableApts, setAvailableApts] = useState<Apartment[]>([]);
  const [availableStores, setAvailableStores] = useState<Store[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Complete sale modal
  const [completeModal, setCompleteModal] = useState<Sale | null>(null);
  const [completing, setCompleting] = useState(false);

  const [form, setForm] = useState({
    unitType: 'APARTMENT' as 'APARTMENT' | 'STORE',
    apartmentId: '',
    storeId: '',
    clientId: '',
    salePrice: 0,
    paidAmount: 0,
    saleType: 'SOLD' as 'SOLD' | 'RESERVED',
    paymentMethod: 'CASH' as 'CASH' | 'CHEQUE',
    chequeNumber: '',
    chequeDueDate: '',
    saleDate: new Date().toISOString().split('T')[0],
  });

  const fetchSales = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await salesApi.getAll(token, page, 10, search, statusFilter);
      setSales(res.data);
      setTotalPages(res.meta.totalPages);
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  }, [token, page, search, statusFilter]);

  useEffect(() => { fetchSales(); }, [fetchSales]);

  const openCreate = async () => {
    if (!token) return;
    try {
      const [aptsRes, storesRes, clientsRes] = await Promise.all([
        apartmentsApi.getAll(token, 1, 100, '', '', 'AVAILABLE'),
        storesApi.getAll(token, 1, 100, '', '', 'AVAILABLE'),
        clientsApi.getAll(token, 1, 100),
      ]);
      setAvailableApts(aptsRes.data);
      setAvailableStores(storesRes.data);
      setClients(clientsRes.data);

      const hasApartment = aptsRes.data.length > 0;
      const hasStore = storesRes.data.length > 0;

      if (!hasApartment && !hasStore) {
        toast.error('Aucun bien disponible (appartement ou commerce)');
        return;
      }
      if (clientsRes.data.length === 0) {
        toast.error('Aucun client enregistré');
        return;
      }

      const defaultUnitType = hasApartment ? 'APARTMENT' : 'STORE';
      const defaultApartment = aptsRes.data[0];
      const defaultStore = storesRes.data[0];

      setForm({
        unitType: defaultUnitType,
        apartmentId: defaultUnitType === 'APARTMENT' ? defaultApartment?.id || '' : '',
        storeId: defaultUnitType === 'STORE' ? defaultStore?.id || '' : '',
        clientId: clientsRes.data[0]?.id || '',
        salePrice: defaultUnitType === 'APARTMENT' ? defaultApartment?.price || 0 : defaultStore?.price || 0,
        paidAmount: 0,
        saleType: 'SOLD',
        paymentMethod: 'CASH',
        chequeNumber: '',
        chequeDueDate: '',
        saleDate: new Date().toISOString().split('T')[0],
      });
      setShowModal(true);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        apartmentId: form.unitType === 'APARTMENT' ? form.apartmentId : undefined,
        storeId: form.unitType === 'STORE' ? form.storeId : undefined,
      };
      await salesApi.create(token, payload);
      const msg = form.saleType === 'RESERVED'
        ? 'Réservation enregistrée'
        : 'Vente enregistrée — bien marqué comme vendu';
      toast.success(msg);
      setShowModal(false);
      fetchSales();
    } catch (err: any) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const handleCompleteSale = async () => {
    if (!token || !completeModal) return;
    setCompleting(true);
    try {
      await salesApi.completeSale(token, completeModal.id);
      toast.success('Vente complétée — bien marqué comme vendu');
      setCompleteModal(null);
      fetchSales();
    } catch (err: any) { toast.error(err.message); }
    finally { setCompleting(false); }
  };

  const handleDelete = async () => {
    if (!token || !deleteId) return;
    setDeleting(true);
    try {
      await salesApi.delete(token, deleteId);
      toast.success('Vente supprimée — bien remis en disponible');
      setDeleteId(null);
      fetchSales();
    } catch (err: any) { toast.error(err.message); }
    finally { setDeleting(false); }
  };

  // Auto-set price when apartment changes
  const handleAptChange = (aptId: string) => {
    const apt = availableApts.find((a) => a.id === aptId);
    setForm({ ...form, apartmentId: aptId, salePrice: apt?.price || form.salePrice });
  };

  const handleStoreChange = (storeId: string) => {
    const store = availableStores.find((s) => s.id === storeId);
    setForm({ ...form, storeId, salePrice: store?.price || form.salePrice });
  };

  const handleUnitTypeChange = (unitType: 'APARTMENT' | 'STORE') => {
    if (unitType === 'APARTMENT') {
      const apt = availableApts[0];
      setForm({
        ...form,
        unitType,
        apartmentId: apt?.id || '',
        storeId: '',
        salePrice: apt?.price || form.salePrice,
      });
      return;
    }

    const store = availableStores[0];
    setForm({
      ...form,
      unitType,
      apartmentId: '',
      storeId: store?.id || '',
      salePrice: store?.price || form.salePrice,
    });
  };

  // Status badge helper
  const getSaleStatusBadge = (status: string) => {
    if (status === 'RESERVED') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3 h-3" /> Réservé
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
        <CheckCircle2 className="w-3 h-3" /> Vendu
      </span>
    );
  };

  // Payment progress
  const getPaymentProgress = (sale: Sale) => {
    const percent = sale.salePrice > 0 ? Math.round((sale.paidAmount / sale.salePrice) * 100) : 0;
    return percent;
  };

  return (
    <DashboardLayout requiredRoles={['TENANT_ADMIN', 'COMMERCIAL']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Ventes & Réservations</h1>
            <p className="text-gray-500 mt-1">Enregistrez vos ventes et gérez les réservations</p>
          </div>
          <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4 mr-2" /> Nouvelle Opération</button>
        </div>

        <div className="card">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="flex-1">
              <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Rechercher une vente..." />
            </div>
            <select className="input w-auto" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">Tous les statuts</option>
              <option value="RESERVED">Réservations</option>
              <option value="SOLD">Ventes complètes</option>
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
          ) : sales.length === 0 ? (
            <EmptyState title="Aucune vente" description="Enregistrez votre première vente ou réservation" action={<button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4 mr-2" /> Enregistrer</button>} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Bien</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Projet</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Client</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Statut</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Prix</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Payé</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Date</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Échéance</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((s) => {
                      const progress = getPaymentProgress(s);
                      const remaining = s.salePrice - s.paidAmount;
                      return (
                        <tr key={s.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-3 px-4 text-gray-600">
                            {s.apartmentId
                              ? `Appartement ${s.apartment?.number || '-'}`
                              : `Commerce ${s.store?.number || '-'}`}
                          </td>
                          <td className="py-3 px-4 text-gray-600">{s.apartment?.project?.name || s.store?.project?.name}</td>
                          <td className="py-3 px-4 text-gray-600">{s.client?.name}</td>
                          <td className="py-3 px-4">{getSaleStatusBadge(s.status)}</td>
                          <td className="py-3 px-4 text-gray-900 font-semibold">{formatCurrency(s.salePrice)}</td>
                          <td className="py-3 px-4">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className={s.status === 'SOLD' ? 'text-green-600 font-medium' : 'text-amber-600 font-medium'}>
                                  {formatCurrency(s.paidAmount)}
                                </span>
                                <span className="text-gray-400">{progress}%</span>
                              </div>
                              <div className="w-full bg-gray-100 rounded-full h-1.5">
                                <div
                                  className={`h-1.5 rounded-full transition-all ${progress >= 100 ? 'bg-green-500' : 'bg-amber-400'}`}
                                  style={{ width: `${Math.min(progress, 100)}%` }}
                                />
                              </div>
                              {s.status === 'RESERVED' && remaining > 0 && (
                                <p className="text-xs text-gray-400">Reste: {formatCurrency(remaining)}</p>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-gray-600">{formatDate(s.saleDate)}</td>
                          <td className="py-3 px-4 text-gray-600">
                            {s.paymentMethod === 'CHEQUE' && s.chequeDueDate
                              ? formatDate(s.chequeDueDate)
                              : <span className="text-gray-300">—</span>}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1">
                              {s.status === 'RESERVED' && (
                                <button
                                  onClick={() => setCompleteModal(s)}
                                  className="p-1.5 rounded-lg hover:bg-green-50 transition-colors"
                                  title="Compléter la vente"
                                >
                                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                                </button>
                              )}
                              <button onClick={() => setDeleteId(s.id)} className="p-1.5 rounded-lg hover:bg-red-50 transition-colors">
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>

      {/* Create Sale/Reservation Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Nouvelle opération">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Sale type selector */}
          <div>
            <label className="label">Type d&apos;opération</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, saleType: 'SOLD', paidAmount: form.salePrice })}
                className={`flex items-center gap-2 p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                  form.saleType === 'SOLD'
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                Vente complète
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, saleType: 'RESERVED', paidAmount: 0 })}
                className={`flex items-center gap-2 p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                  form.saleType === 'RESERVED'
                    ? 'border-amber-500 bg-amber-50 text-amber-700'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                <Clock className="w-4 h-4" />
                Réservation
              </button>
            </div>
          </div>

          <div>
            <label className="label">Type de bien</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleUnitTypeChange('APARTMENT')}
                disabled={availableApts.length === 0}
                className={`flex items-center justify-center gap-2 p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                  form.unitType === 'APARTMENT'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                } ${availableApts.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                Appartement
              </button>
              <button
                type="button"
                onClick={() => handleUnitTypeChange('STORE')}
                disabled={availableStores.length === 0}
                className={`flex items-center justify-center gap-2 p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                  form.unitType === 'STORE'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                } ${availableStores.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                Commerce
              </button>
            </div>
          </div>

          {form.unitType === 'APARTMENT' ? (
            <div>
              <label className="label">Appartement (disponibles uniquement)</label>
              <select className="input" value={form.apartmentId} onChange={(e) => handleAptChange(e.target.value)} required>
                {availableApts.map((apt) => (
                  <option key={apt.id} value={apt.id}>
                    {apt.project?.name} - Apt {apt.number} (Étage {apt.floor}, {apt.surface}m²) - {formatCurrency(apt.price)}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="label">Commerce (disponibles uniquement)</label>
              <select className="input" value={form.storeId} onChange={(e) => handleStoreChange(e.target.value)} required>
                {availableStores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.project?.name} - Commerce {store.number} (Étage {store.floor}, {store.surface}m²) - {formatCurrency(store.price)}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="label">Client</label>
            <select className="input" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} required>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.cin})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Prix de vente (MAD)</label>
              <input type="number" step="0.01" className="input" value={form.salePrice} onChange={(e) => setForm({ ...form, salePrice: parseFloat(e.target.value) || 0 })} required />
            </div>
            <div>
              <label className="label">Date</label>
              <input type="date" className="input" value={form.saleDate} onChange={(e) => setForm({ ...form, saleDate: e.target.value })} required />
            </div>
          </div>

          {/* Paid amount for reservation */}
          {form.saleType === 'RESERVED' && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2 text-amber-700 text-sm font-medium">
                <Clock className="w-4 h-4" />
                Paiement de l&apos;acompte
              </div>

              {/* Payment method selector */}
              <div>
                <label className="label text-amber-800">Mode de paiement</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, paymentMethod: 'CASH', chequeNumber: '', chequeDueDate: '' })}
                    className={`flex items-center gap-2 p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                      form.paymentMethod === 'CASH'
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    <Banknote className="w-4 h-4" />
                    Espèces
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, paymentMethod: 'CHEQUE' })}
                    className={`flex items-center gap-2 p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                      form.paymentMethod === 'CHEQUE'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    Chèque
                  </button>
                </div>
              </div>

              {/* Cheque number & due date inputs */}
              {form.paymentMethod === 'CHEQUE' && (
                <>
                  <div>
                    <label className="label text-amber-800">Numéro de chèque</label>
                    <input
                      type="text"
                      className="input"
                      value={form.chequeNumber}
                      onChange={(e) => setForm({ ...form, chequeNumber: e.target.value })}
                      placeholder="Numéro du chèque..."
                      required
                    />
                  </div>
                  <div>
                    <label className="label text-amber-800">Date d&apos;échéance</label>
                    <input
                      type="date"
                      className="input"
                      value={form.chequeDueDate}
                      onChange={(e) => setForm({ ...form, chequeDueDate: e.target.value })}
                      required
                    />
                  </div>
                </>
              )}

              {/* Amount input */}
              <div>
                <label className="label text-amber-800">
                  {form.paymentMethod === 'CHEQUE' ? 'Montant du chèque (MAD)' : 'Montant versé (MAD)'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  className="input"
                  value={form.paidAmount}
                  onChange={(e) => setForm({ ...form, paidAmount: parseFloat(e.target.value) || 0 })}
                  placeholder="Montant versé par le client..."
                  required
                />
              </div>

              {form.paidAmount > 0 && form.salePrice > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-amber-700">
                    <span>Acompte: {formatCurrency(form.paidAmount)}</span>
                    <span>Reste: {formatCurrency(Math.max(0, form.salePrice - form.paidAmount))}</span>
                  </div>
                  <div className="w-full bg-amber-200 rounded-full h-2">
                    <div
                      className="h-2 rounded-full bg-amber-500 transition-all"
                      style={{ width: `${Math.min(100, Math.round((form.paidAmount / form.salePrice) * 100))}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Annuler</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving
                ? 'Enregistrement...'
                : form.saleType === 'RESERVED'
                  ? 'Enregistrer la réservation'
                  : 'Enregistrer la vente'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Complete Sale Modal */}
      <ConfirmDialog
        isOpen={!!completeModal}
        onClose={() => setCompleteModal(null)}
        onConfirm={handleCompleteSale}
        title="Compléter la vente"
        message={
          completeModal
            ? `Confirmer le paiement du solde restant de ${formatCurrency(completeModal.salePrice - completeModal.paidAmount)} pour ${completeModal.apartmentId ? `l'appartement ${completeModal.apartment?.number}` : `le commerce ${completeModal.store?.number}`} (client: ${completeModal.client?.name}) ?\n\nLe statut passera de "Réservé" à "Vendu".`
            : ''
        }
        isLoading={completing}
      />

      {/* Delete Confirm */}
      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Annuler l'opération" message="Êtes-vous sûr ? Le bien sera remis en statut disponible." isLoading={deleting} />
    </DashboardLayout>
  );
}
