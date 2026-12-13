'use client';

import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Edit3,
  Trash2,
  Plus,
  Save,
  Send,
  X,
  Search,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  Star,
  Layers,
  Filter,
  Clock,
  Briefcase,
} from 'lucide-react';

interface PricingItem {
  id: number;
  service_id: number;
  service_title: string;
  service_code: string;
  published_package_name: string;
  published_price_display: string;
  published_cadence_label: string;
  published_badge_label: string | null;
  published_is_popular: number;
  published_description: string;
  published_features: string[];
  published_display_order: number;
  published_is_visible: number;
  draft_package_name: string;
  draft_price_display: string;
  draft_cadence_label: string;
  draft_badge_label: string | null;
  draft_is_popular: number;
  draft_description: string;
  draft_features: string[];
  draft_display_order: number;
  draft_is_visible: number;
  is_demo_pricing: number;
  has_unpublished_changes: number;
  concurrency_token: string;
  last_published_at: string | null;
  draft_updated_at: string | null;
}

interface ServiceOption {
  id: number;
  published_title: string;
  published_short_title: string;
  service_code: string;
}

export default function PricingAdminPage() {
  const [packages, setPackages] = useState<PricingItem[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<string>('all');
  const [userRole, setUserRole] = useState<'super_admin' | 'editor'>('editor');

  // Modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<PricingItem | null>(null);

  // Form Fields
  const [formServiceId, setFormServiceId] = useState<number>(1);
  const [formPackageName, setFormPackageName] = useState('');
  const [formPriceDisplay, setFormPriceDisplay] = useState('');
  const [formCadenceLabel, setFormCadenceLabel] = useState('One-time illustrative demo pricing');
  const [formBadgeLabel, setFormBadgeLabel] = useState('');
  const [formIsPopular, setFormIsPopular] = useState<number>(0);
  const [formDescription, setFormDescription] = useState('');
  const [formFeaturesText, setFormFeaturesText] = useState('');
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formIsVisible, setFormIsVisible] = useState<number>(1);
  const [formIsDemoPricing, setFormIsDemoPricing] = useState<number>(1);

  // Feedback & OCC
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  const fetchSessionAndData = async () => {
    setIsLoading(true);
    try {
      const meRes = await fetch('/api/admin/auth/me');
      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData?.user?.role) setUserRole(meData.user.role);
      }

      // Fetch services for dropdown options
      const sRes = await fetch('/api/admin/services');
      if (sRes.ok) {
        const sData = await sRes.json();
        setServices(sData.services || []);
      }

      // Fetch pricing packages
      const url = selectedServiceFilter === 'all'
        ? '/api/admin/pricing'
        : `/api/admin/pricing?serviceId=${selectedServiceFilter}`;
      const pRes = await fetch(url);
      if (pRes.ok) {
        const pData = await pRes.json();
        setPackages(pData.packages || []);
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to connect to pricing API.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndData();
  }, [selectedServiceFilter]);

  const openCreateModal = () => {
    setFormServiceId(services[0]?.id || 1);
    setFormPackageName('');
    setFormPriceDisplay('');
    setFormCadenceLabel('One-time illustrative demo pricing');
    setFormBadgeLabel('');
    setFormIsPopular(0);
    setFormDescription('');
    setFormFeaturesText('');
    setFormDisplayOrder(packages.length);
    setFormIsVisible(1);
    setFormIsDemoPricing(1);
    setConflictError(null);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (pkg: PricingItem) => {
    setSelectedPackage(pkg);
    setFormServiceId(pkg.service_id);
    setFormPackageName(pkg.draft_package_name);
    setFormPriceDisplay(pkg.draft_price_display);
    setFormCadenceLabel(pkg.draft_cadence_label || 'One-time illustrative demo pricing');
    setFormBadgeLabel(pkg.draft_badge_label || '');
    setFormIsPopular(pkg.draft_is_popular);
    setFormDescription(pkg.draft_description);
    setFormFeaturesText((pkg.draft_features || []).join('\n'));
    setFormDisplayOrder(pkg.draft_display_order);
    setFormIsVisible(pkg.draft_is_visible);
    setFormIsDemoPricing(pkg.is_demo_pricing);
    setConflictError(null);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (pkg: PricingItem) => {
    setSelectedPackage(pkg);
    setIsDeleteModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setConflictError(null);

    const features = formFeaturesText.split('\n').map((s) => s.trim()).filter(Boolean);

    try {
      const res = await fetch('/api/admin/pricing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: formServiceId,
          packageName: formPackageName,
          priceDisplay: formPriceDisplay,
          cadenceLabel: formCadenceLabel,
          badgeLabel: formBadgeLabel || null,
          isPopular: formIsPopular,
          description: formDescription,
          features,
          displayOrder: formDisplayOrder,
          isVisible: formIsVisible,
          isDemoPricing: formIsDemoPricing,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setConflictError(data.error || 'Failed to create pricing package.');
      } else {
        setFeedback({ type: 'success', message: `Package '${formPackageName}' created successfully.` });
        setIsCreateModalOpen(false);
        fetchSessionAndData();
      }
    } catch (err: any) {
      setConflictError(err.message || 'Network error.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateDraft = async () => {
    if (!selectedPackage) return;
    setActionLoading(true);
    setConflictError(null);

    const features = formFeaturesText.split('\n').map((s) => s.trim()).filter(Boolean);

    try {
      const res = await fetch(`/api/admin/pricing/${selectedPackage.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          concurrencyToken: selectedPackage.concurrency_token,
          serviceId: formServiceId,
          packageName: formPackageName,
          priceDisplay: formPriceDisplay,
          cadenceLabel: formCadenceLabel,
          badgeLabel: formBadgeLabel || null,
          isPopular: formIsPopular,
          description: formDescription,
          features,
          displayOrder: formDisplayOrder,
          isVisible: formIsVisible,
          isDemoPricing: formIsDemoPricing,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'CONCURRENCY_CONFLICT') {
          setConflictError('Conflict: Content has been modified by another admin. Please reload before saving.');
        } else {
          setConflictError(data.error || 'Failed to save draft.');
        }
      } else {
        setFeedback({ type: 'success', message: 'Pricing package draft saved.' });
        setIsEditModalOpen(false);
        fetchSessionAndData();
      }
    } catch (err: any) {
      setConflictError(err.message || 'Network error.');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePublish = async (packageId: number, token: string) => {
    setActionLoading(true);
    setConflictError(null);

    try {
      const res = await fetch(`/api/admin/pricing/${packageId}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: token }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'CONCURRENCY_CONFLICT') {
          setConflictError('Conflict: Package was modified elsewhere. Please refresh before publishing.');
        } else {
          setFeedback({ type: 'error', message: data.error || 'Publish failed.' });
        }
      } else {
        setFeedback({ type: 'success', message: `Pricing package published to live site as Version ${data.versionNumber}.` });
        if (isEditModalOpen) setIsEditModalOpen(false);
        fetchSessionAndData();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error publishing package.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDiscard = async (packageId: number, token: string) => {
    if (!confirm('Are you sure you want to discard unpublished draft changes?')) return;
    setActionLoading(true);

    try {
      const res = await fetch(`/api/admin/pricing/${packageId}/discard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: token }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Failed to discard draft.' });
      } else {
        setFeedback({ type: 'success', message: 'Draft reverted to published state.' });
        if (isEditModalOpen) setIsEditModalOpen(false);
        fetchSessionAndData();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedPackage) return;
    setActionLoading(true);

    try {
      const res = await fetch(`/api/admin/pricing/${selectedPackage.id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Failed to delete package.' });
      } else {
        setFeedback({ type: 'success', message: `Package '${selectedPackage.published_package_name}' deleted successfully.` });
        setIsDeleteModalOpen(false);
        fetchSessionAndData();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error.' });
    } finally {
      setActionLoading(false);
    }
  };

  const filteredPackages = packages.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.published_package_name.toLowerCase().includes(q) ||
      p.draft_package_name.toLowerCase().includes(q) ||
      p.service_title.toLowerCase().includes(q) ||
      p.published_price_display.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-brand-blue rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-brand-dark">Pricing &amp; Packages Manager</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure transparent demo packages, pricing tiers, deliverables, and popular flags
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchSessionAndData}
            className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          {userRole === 'super_admin' && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-blue hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Package</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by package, service, or price..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
          />
        </div>

        <div>
          <select
            value={selectedServiceFilter}
            onChange={(e) => setSelectedServiceFilter(e.target.value)}
            className="w-full py-2.5 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-blue"
          >
            <option value="all">All Service Pillars ({packages.length})</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.published_short_title}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-semibold">Draft Changes</span>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            {packages.filter((p) => p.has_unpublished_changes === 1).length} Pending
          </span>
        </div>
      </div>

      {/* Packages Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-200 text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Package Name</th>
                <th className="py-3.5 px-4">Service Pillar</th>
                <th className="py-3.5 px-4">Price Display</th>
                <th className="py-3.5 px-4 text-center">Popular Flag</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Visibility</th>
                <th className="py-3.5 px-4 text-center">Order</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredPackages.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    {isLoading ? 'Loading packages...' : 'No pricing packages found.'}
                  </td>
                </tr>
              ) : (
                filteredPackages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-4">
                      <div>
                        <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                          <span>{pkg.draft_package_name}</span>
                          {pkg.draft_badge_label && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                              {pkg.draft_badge_label}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{pkg.draft_description}</div>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-semibold text-brand-dark">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-[11px]">
                        <Briefcase className="w-3 h-3 text-brand-blue" />
                        <span>{pkg.service_title}</span>
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-extrabold text-brand-orange text-sm">{pkg.draft_price_display}</span>
                      <span className="text-[10px] text-slate-400 block">{pkg.draft_cadence_label}</span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {pkg.draft_is_popular === 1 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-orange-100 text-brand-orange border border-orange-200">
                          <Star className="w-3 h-3 fill-brand-orange" />
                          <span>POPULAR</span>
                        </span>
                      ) : (
                        <span className="text-slate-300 font-semibold text-[11px]">&mdash;</span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-center">
                      {pkg.has_unpublished_changes === 1 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3 h-3" />
                          <span>Draft Pending</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Published</span>
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          pkg.draft_is_visible === 1
                            ? 'bg-blue-50 text-brand-blue'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {pkg.draft_is_visible === 1 ? 'Visible' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center font-bold text-slate-700">
                      {pkg.draft_display_order}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(pkg)}
                          className="p-1.5 text-slate-600 hover:text-brand-blue hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit Package"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {pkg.has_unpublished_changes === 1 && (
                          <button
                            onClick={() => handleDiscard(pkg.id, pkg.concurrency_token)}
                            className="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Discard Draft Changes"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}

                        {userRole === 'super_admin' && pkg.has_unpublished_changes === 1 && (
                          <button
                            onClick={() => handlePublish(pkg.id, pkg.concurrency_token)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Publish Package to Live Website"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        )}

                        {userRole === 'super_admin' && (
                          <button
                            onClick={() => openDeleteModal(pkg)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Package"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && selectedPackage && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-150">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 text-brand-blue rounded-xl">
                  <DollarSign className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-brand-dark">Edit Package: {selectedPackage.draft_package_name}</h2>
                  <p className="text-xs text-slate-500">Service: {selectedPackage.service_title}</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs font-medium">
              {conflictError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{conflictError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Target Service Pillar *</label>
                  <select
                    value={formServiceId}
                    onChange={(e) => setFormServiceId(parseInt(e.target.value, 10))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue bg-white"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.published_title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Package Name *</label>
                  <input
                    type="text"
                    value={formPackageName}
                    onChange={(e) => setFormPackageName(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Price Display *</label>
                  <input
                    type="text"
                    value={formPriceDisplay}
                    onChange={(e) => setFormPriceDisplay(e.target.value)}
                    placeholder="e.g. LKR 25,000"
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Badge Tag</label>
                  <input
                    type="text"
                    value={formBadgeLabel}
                    onChange={(e) => setFormBadgeLabel(e.target.value)}
                    placeholder="e.g. Essential Presence"
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Display Order</label>
                  <input
                    type="number"
                    value={formDisplayOrder}
                    onChange={(e) => setFormDisplayOrder(parseInt(e.target.value, 10) || 0)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Cadence / Disclaimer Subtitle</label>
                <input
                  type="text"
                  value={formCadenceLabel}
                  onChange={(e) => setFormCadenceLabel(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Package Description</label>
                <textarea
                  rows={2}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Deliverables & Features (One item per line)
                </label>
                <textarea
                  rows={5}
                  value={formFeaturesText}
                  onChange={(e) => setFormFeaturesText(e.target.value)}
                  placeholder="Responsive Single-Page Layout&#10;Lead Form Setup&#10;..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsPopular === 1}
                    onChange={(e) => setFormIsPopular(e.target.checked ? 1 : 0)}
                    className="rounded text-brand-orange focus:ring-brand-orange w-4 h-4"
                  />
                  <span className="text-xs font-bold text-slate-700">Highlight as &quot;Popular Choice&quot;</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsVisible === 1}
                    onChange={(e) => setFormIsVisible(e.target.checked ? 1 : 0)}
                    className="rounded text-brand-blue focus:ring-brand-blue w-4 h-4"
                  />
                  <span className="text-xs font-bold text-slate-700">Visible on Public Site</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsDemoPricing === 1}
                    onChange={(e) => setFormIsDemoPricing(e.target.checked ? 1 : 0)}
                    className="rounded text-slate-600 focus:ring-slate-600 w-4 h-4"
                  />
                  <span className="text-xs font-bold text-slate-700">Illustrative Demo Pricing</span>
                </label>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-100"
              >
                Cancel
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleUpdateDraft}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Draft</span>
                </button>

                {userRole === 'super_admin' && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={async () => {
                      await handleUpdateDraft();
                      if (selectedPackage) {
                        await handlePublish(selectedPackage.id, selectedPackage.concurrency_token);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>Save &amp; Publish</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-150">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 text-brand-blue rounded-xl">
                  <Plus className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-brand-dark">Add New Pricing Package</h2>
                  <p className="text-xs text-slate-500">Create a new pricing tier under a service pillar</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 overflow-y-auto space-y-4 text-xs font-medium">
                {conflictError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{conflictError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Target Service Pillar *</label>
                    <select
                      value={formServiceId}
                      onChange={(e) => setFormServiceId(parseInt(e.target.value, 10))}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue bg-white"
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.published_title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Package Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Enterprise Accelerator"
                      value={formPackageName}
                      onChange={(e) => setFormPackageName(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Price Display *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. LKR 150,000"
                      value={formPriceDisplay}
                      onChange={(e) => setFormPriceDisplay(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Badge Tag</label>
                    <input
                      type="text"
                      placeholder="e.g. Best Value"
                      value={formBadgeLabel}
                      onChange={(e) => setFormBadgeLabel(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Display Order</label>
                    <input
                      type="number"
                      value={formDisplayOrder}
                      onChange={(e) => setFormDisplayOrder(parseInt(e.target.value, 10) || 0)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Description *</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Short description of this package..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Features / Deliverables (One item per line) *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Dedicated technical lead&#10;Custom solution architecture&#10;..."
                    value={formFeaturesText}
                    onChange={(e) => setFormFeaturesText(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsPopular === 1}
                      onChange={(e) => setFormIsPopular(e.target.checked ? 1 : 0)}
                      className="rounded text-brand-orange focus:ring-brand-orange w-4 h-4"
                    />
                    <span className="text-xs font-bold text-slate-700">Popular Choice</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsVisible === 1}
                      onChange={(e) => setFormIsVisible(e.target.checked ? 1 : 0)}
                      className="rounded text-brand-blue focus:ring-brand-blue w-4 h-4"
                    />
                    <span className="text-xs font-bold text-slate-700">Visible on Site</span>
                  </label>
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-100"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-blue hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Package</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && selectedPackage && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-2.5 bg-red-100 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Delete Package?</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete <strong>{selectedPackage.published_package_name}</strong> ({selectedPackage.service_title})?
            </p>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
