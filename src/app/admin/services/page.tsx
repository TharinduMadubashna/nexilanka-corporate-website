'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Briefcase,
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
  ExternalLink,
  DollarSign,
  Layers,
  Code2,
  TrendingUp,
  Palette,
  Mail,
  Cloud,
  Clock,
} from 'lucide-react';

interface ServiceItem {
  id: number;
  service_code: string;
  icon_name: string;
  published_title: string;
  published_short_title: string;
  published_tagline: string;
  published_description: string;
  published_sub_services: string[];
  published_features: string[];
  published_display_order: number;
  published_is_visible: number;
  draft_title: string;
  draft_short_title: string;
  draft_tagline: string;
  draft_description: string;
  draft_sub_services: string[];
  draft_features: string[];
  draft_display_order: number;
  draft_is_visible: number;
  package_count: number;
  has_unpublished_changes: number;
  concurrency_token: string;
  last_published_at: string | null;
  draft_updated_at: string | null;
}

export default function ServicesAdminPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [userRole, setUserRole] = useState<'super_admin' | 'editor'>('editor');

  // Modal States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);

  // Form Fields
  const [formServiceCode, setFormServiceCode] = useState('');
  const [formIconName, setFormIconName] = useState('Code2');
  const [formTitle, setFormTitle] = useState('');
  const [formShortTitle, setFormShortTitle] = useState('');
  const [formTagline, setFormTagline] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSubServicesText, setFormSubServicesText] = useState('');
  const [formFeaturesText, setFormFeaturesText] = useState('');
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formIsVisible, setFormIsVisible] = useState<number>(1);

  // Status & Feedback
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  const fetchSessionAndServices = async () => {
    setIsLoading(true);
    try {
      const meRes = await fetch('/api/admin/auth/me');
      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData?.user?.role) setUserRole(meData.user.role);
      }

      const res = await fetch('/api/admin/services');
      if (res.ok) {
        const data = await res.json();
        setServices(data.services || []);
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to connect to admin services API.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndServices();
  }, []);

  const openCreateModal = () => {
    setFormServiceCode('');
    setFormIconName('Code2');
    setFormTitle('');
    setFormShortTitle('');
    setFormTagline('');
    setFormDescription('');
    setFormSubServicesText('');
    setFormFeaturesText('');
    setFormDisplayOrder(services.length);
    setFormIsVisible(1);
    setConflictError(null);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (svc: ServiceItem) => {
    setSelectedService(svc);
    setFormServiceCode(svc.service_code);
    setFormIconName(svc.icon_name || 'Code2');
    setFormTitle(svc.draft_title);
    setFormShortTitle(svc.draft_short_title);
    setFormTagline(svc.draft_tagline);
    setFormDescription(svc.draft_description);
    setFormSubServicesText((svc.draft_sub_services || []).join('\n'));
    setFormFeaturesText((svc.draft_features || []).join('\n'));
    setFormDisplayOrder(svc.draft_display_order);
    setFormIsVisible(svc.draft_is_visible);
    setConflictError(null);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (svc: ServiceItem) => {
    setSelectedService(svc);
    setIsDeleteModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setConflictError(null);

    const subServices = formSubServicesText.split('\n').map((s) => s.trim()).filter(Boolean);
    const features = formFeaturesText.split('\n').map((s) => s.trim()).filter(Boolean);

    try {
      const res = await fetch('/api/admin/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceCode: formServiceCode,
          iconName: formIconName,
          title: formTitle,
          shortTitle: formShortTitle,
          tagline: formTagline,
          description: formDescription,
          subServices,
          features,
          displayOrder: formDisplayOrder,
          isVisible: formIsVisible,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setConflictError(data.error || 'Failed to create service.');
      } else {
        setFeedback({ type: 'success', message: `Service '${formTitle}' created successfully.` });
        setIsCreateModalOpen(false);
        fetchSessionAndServices();
      }
    } catch (err: any) {
      setConflictError(err.message || 'Network error.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateDraft = async () => {
    if (!selectedService) return;
    setActionLoading(true);
    setConflictError(null);

    const subServices = formSubServicesText.split('\n').map((s) => s.trim()).filter(Boolean);
    const features = formFeaturesText.split('\n').map((s) => s.trim()).filter(Boolean);

    try {
      const res = await fetch(`/api/admin/services/${selectedService.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          concurrencyToken: selectedService.concurrency_token,
          iconName: formIconName,
          title: formTitle,
          shortTitle: formShortTitle,
          tagline: formTagline,
          description: formDescription,
          subServices,
          features,
          displayOrder: formDisplayOrder,
          isVisible: formIsVisible,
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
        setFeedback({ type: 'success', message: 'Draft saved successfully.' });
        setIsEditModalOpen(false);
        fetchSessionAndServices();
      }
    } catch (err: any) {
      setConflictError(err.message || 'Network error.');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePublish = async (serviceId: number, token: string) => {
    setActionLoading(true);
    setConflictError(null);

    try {
      const res = await fetch(`/api/admin/services/${serviceId}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: token }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'CONCURRENCY_CONFLICT') {
          setConflictError('Conflict: Service was modified elsewhere. Please refresh before publishing.');
        } else {
          setFeedback({ type: 'error', message: data.error || 'Publish failed.' });
        }
      } else {
        setFeedback({ type: 'success', message: `Service published to live site as Version ${data.versionNumber}.` });
        if (isEditModalOpen) setIsEditModalOpen(false);
        fetchSessionAndServices();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error publishing service.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDiscard = async (serviceId: number, token: string) => {
    if (!confirm('Are you sure you want to discard unpublished draft changes?')) return;
    setActionLoading(true);

    try {
      const res = await fetch(`/api/admin/services/${serviceId}/discard`, {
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
        fetchSessionAndServices();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedService) return;
    setActionLoading(true);

    try {
      const res = await fetch(`/api/admin/services/${selectedService.id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', message: data.error || 'Failed to delete service.' });
      } else {
        setFeedback({ type: 'success', message: `Service '${selectedService.published_title}' deleted successfully.` });
        setIsDeleteModalOpen(false);
        fetchSessionAndServices();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Network error.' });
    } finally {
      setActionLoading(false);
    }
  };

  const filteredServices = services.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
      s.published_title.toLowerCase().includes(q) ||
      s.service_code.toLowerCase().includes(q) ||
      s.draft_title.toLowerCase().includes(q)
    );
  });

  const renderIcon = (name: string) => {
    switch (name) {
      case 'Code2':
        return <Code2 className="w-5 h-5 text-brand-orange" />;
      case 'TrendingUp':
        return <TrendingUp className="w-5 h-5 text-brand-blue" />;
      case 'Palette':
        return <Palette className="w-5 h-5 text-brand-orange" />;
      case 'Mail':
        return <Mail className="w-5 h-5 text-brand-blue" />;
      case 'Cloud':
        return <Cloud className="w-5 h-5 text-brand-orange" />;
      default:
        return <Briefcase className="w-5 h-5 text-brand-blue" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-brand-blue rounded-xl">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-brand-dark">Services CMS Management</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage 5 Core Pillars, technical offerings, capabilities, and linked pricing tiers
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchSessionAndServices}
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
              <span>Add New Service</span>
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

      {/* Search & Overview Stats Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title or service code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
          />
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-semibold">Total Pillars</span>
          <span className="text-sm font-extrabold text-brand-dark">{services.length}</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-semibold">Draft Changes</span>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            {services.filter((s) => s.has_unpublished_changes === 1).length} Pending
          </span>
        </div>
      </div>

      {/* Services List Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-200 text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Service Pillar</th>
                <th className="py-3.5 px-4">Code / Slug</th>
                <th className="py-3.5 px-4">Sub-Services & Features</th>
                <th className="py-3.5 px-4 text-center">Packages</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Visibility</th>
                <th className="py-3.5 px-4 text-center">Order</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredServices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    {isLoading ? 'Loading services...' : 'No services found matching your criteria.'}
                  </td>
                </tr>
              ) : (
                filteredServices.map((svc) => (
                  <tr key={svc.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 rounded-xl border border-slate-200 shrink-0">
                          {renderIcon(svc.icon_name)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{svc.draft_title}</div>
                          <div className="text-[11px] text-slate-400">{svc.draft_short_title}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono text-[11px] text-slate-500">
                      /{svc.service_code}
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-[11px] text-slate-600">
                        <span className="font-bold text-brand-dark">{svc.draft_sub_services?.length || 0}</span> offerings &bull;{' '}
                        <span className="font-bold text-brand-dark">{svc.draft_features?.length || 0}</span> features
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <Link
                        href={`/admin/pricing?serviceId=${svc.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-brand-blue hover:bg-blue-100 font-bold transition-colors"
                        title="Manage linked pricing tiers"
                      >
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>{svc.package_count || 0}</span>
                      </Link>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {svc.has_unpublished_changes === 1 ? (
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
                          svc.draft_is_visible === 1
                            ? 'bg-blue-50 text-brand-blue'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {svc.draft_is_visible === 1 ? 'Visible' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center font-bold text-slate-700">
                      {svc.draft_display_order}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(svc)}
                          className="p-1.5 text-slate-600 hover:text-brand-blue hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit Service Details"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {svc.has_unpublished_changes === 1 && (
                          <button
                            onClick={() => handleDiscard(svc.id, svc.concurrency_token)}
                            className="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Discard Draft Changes"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}

                        {userRole === 'super_admin' && svc.has_unpublished_changes === 1 && (
                          <button
                            onClick={() => handlePublish(svc.id, svc.concurrency_token)}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Publish Draft to Live Website"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        )}

                        {userRole === 'super_admin' && (
                          <button
                            onClick={() => openDeleteModal(svc)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Service"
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
      {isEditModalOpen && selectedService && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-150">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 text-brand-blue rounded-xl">
                  {renderIcon(formIconName)}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-brand-dark">Edit Service: {selectedService.draft_title}</h2>
                  <p className="text-xs text-slate-500">Service Code: /{selectedService.service_code}</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs font-medium">
              {conflictError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{conflictError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Display Title *</label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Short Title (Nav & Tabs) *</label>
                  <input
                    type="text"
                    value={formShortTitle}
                    onChange={(e) => setFormShortTitle(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Icon Representation</label>
                  <select
                    value={formIconName}
                    onChange={(e) => setFormIconName(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue bg-white"
                  >
                    <option value="Code2">Code2 (Web Development)</option>
                    <option value="TrendingUp">TrendingUp (Marketing)</option>
                    <option value="Palette">Palette (Graphic Design)</option>
                    <option value="Mail">Mail (Email & Workspace)</option>
                    <option value="Cloud">Cloud (IT & Infrastructure)</option>
                  </select>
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
                <label className="block text-slate-700 font-bold mb-1">Tagline</label>
                <input
                  type="text"
                  value={formTagline}
                  onChange={(e) => setFormTagline(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Overview Description</label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Core Offerings / Sub-Services (One item per line)
                </label>
                <textarea
                  rows={4}
                  value={formSubServicesText}
                  onChange={(e) => setFormSubServicesText(e.target.value)}
                  placeholder="Business & Corporate Websites&#10;E-commerce Websites & Storefronts&#10;..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Key Capabilities / Features (One item per line)
                </label>
                <textarea
                  rows={4}
                  value={formFeaturesText}
                  onChange={(e) => setFormFeaturesText(e.target.value)}
                  placeholder="Responsive across Mobile (375px), Tablet (768px), and Desktop (1280px+)&#10;Lighthouse 95+ performance optimization&#10;..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsVisible === 1}
                    onChange={(e) => setFormIsVisible(e.target.checked ? 1 : 0)}
                    className="rounded text-brand-blue focus:ring-brand-blue w-4 h-4"
                  />
                  <span className="text-xs font-bold text-slate-700">Service is visible on public website</span>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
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
                      if (selectedService) {
                        await handlePublish(selectedService.id, selectedService.concurrency_token);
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
                  <h2 className="text-lg font-bold text-brand-dark">Add New Service Pillar</h2>
                  <p className="text-xs text-slate-500">Create a new core capability pillar</p>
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
                    <label className="block text-slate-700 font-bold mb-1">Service Code (Slug) *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. artificial-intelligence"
                      value={formServiceCode}
                      onChange={(e) => setFormServiceCode(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Icon Representation</label>
                    <select
                      value={formIconName}
                      onChange={(e) => setFormIconName(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue bg-white"
                    >
                      <option value="Code2">Code2 (Web Development)</option>
                      <option value="TrendingUp">TrendingUp (Marketing)</option>
                      <option value="Palette">Palette (Graphic Design)</option>
                      <option value="Mail">Mail (Email & Workspace)</option>
                      <option value="Cloud">Cloud (IT & Infrastructure)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Full Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. AI & Enterprise Automation"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Short Title (Nav) *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. AI Automation"
                      value={formShortTitle}
                      onChange={(e) => setFormShortTitle(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Tagline *</label>
                  <input
                    type="text"
                    required
                    placeholder="Short marketing hook..."
                    value={formTagline}
                    onChange={(e) => setFormTagline(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Overview Description *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Full service overview..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Core Offerings / Sub-Services (One item per line)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Generative AI Integration&#10;Workflow Automation&#10;..."
                    value={formSubServicesText}
                    onChange={(e) => setFormSubServicesText(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Key Capabilities / Features (One item per line)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Production SLA&#10;High throughput&#10;..."
                    value={formFeaturesText}
                    onChange={(e) => setFormFeaturesText(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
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
                  <span>Create Service</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && selectedService && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-2.5 bg-red-100 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Delete Service?</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete <strong>{selectedService.published_title}</strong>?
              {selectedService.package_count > 0 && (
                <span className="block mt-2 font-bold text-red-600">
                  Warning: This service has {selectedService.package_count} linked pricing packages which will also be deleted!
                </span>
              )}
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
