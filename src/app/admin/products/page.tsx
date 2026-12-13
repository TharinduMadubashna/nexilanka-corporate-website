'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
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
  ShieldCheck,
  Star,
  Eye,
  EyeOff,
  Store,
  Tag,
} from 'lucide-react';

interface ProductItem {
  id: number;
  product_code: string;
  category: string;
  external_store_url: string;
  is_subsidiary_flagship: number;
  published_title: string;
  published_tagline: string;
  published_description: string;
  published_pricing_note: string | null;
  published_display_order: number;
  published_is_visible: number;
  draft_title: string;
  draft_tagline: string;
  draft_description: string;
  draft_pricing_note: string | null;
  draft_display_order: number;
  draft_is_visible: number;
  has_unpublished_changes: number;
  concurrency_token: string;
  last_published_at: string | null;
  draft_updated_at: string | null;
}

export default function ProductsAdminPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [userRole, setUserRole] = useState<'super_admin' | 'editor'>('editor');

  // Modal States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);

  // Form Fields
  const [formProductCode, setFormProductCode] = useState('');
  const [formCategory, setFormCategory] = useState('Software Licensing Platform');
  const [formExternalStoreUrl, setFormExternalStoreUrl] = useState('https://digitalhub.lk');
  const [formIsSubsidiaryFlagship, setFormIsSubsidiaryFlagship] = useState<number>(0);
  const [formTitle, setFormTitle] = useState('');
  const [formTagline, setFormTagline] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPricingNote, setFormPricingNote] = useState('');
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formIsVisible, setFormIsVisible] = useState<number>(1);

  // Status & Feedback
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  const fetchSessionAndProducts = async () => {
    setIsLoading(true);
    try {
      const meRes = await fetch('/api/admin/auth/me');
      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData?.user?.role) setUserRole(meData.user.role);
      }

      const res = await fetch('/api/admin/products');
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to connect to admin products API.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndProducts();
  }, []);

  const openCreateModal = () => {
    setFormProductCode('');
    setFormCategory('Software Licensing Platform');
    setFormExternalStoreUrl('https://digitalhub.lk');
    setFormIsSubsidiaryFlagship(0);
    setFormTitle('');
    setFormTagline('');
    setFormDescription('');
    setFormPricingNote('');
    setFormDisplayOrder(products.length);
    setFormIsVisible(1);
    setConflictError(null);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (product: ProductItem) => {
    setSelectedProduct(product);
    setFormProductCode(product.product_code);
    setFormCategory(product.category);
    setFormExternalStoreUrl(product.external_store_url);
    setFormIsSubsidiaryFlagship(product.is_subsidiary_flagship);
    setFormTitle(product.draft_title);
    setFormTagline(product.draft_tagline);
    setFormDescription(product.draft_description);
    setFormPricingNote(product.draft_pricing_note || '');
    setFormDisplayOrder(product.draft_display_order);
    setFormIsVisible(product.draft_is_visible);
    setConflictError(null);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (product: ProductItem) => {
    setSelectedProduct(product);
    setIsDeleteModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productCode: formProductCode,
          category: formCategory,
          externalStoreUrl: formExternalStoreUrl,
          isSubsidiaryFlagship: formIsSubsidiaryFlagship,
          title: formTitle,
          tagline: formTagline,
          description: formDescription,
          pricingNote: formPricingNote.trim() || null,
          displayOrder: formDisplayOrder,
          isVisible: formIsVisible,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create product');
      }

      setFeedback({ type: 'success', message: `Product '${formTitle}' created successfully!` });
      setIsCreateModalOpen(false);
      fetchSessionAndProducts();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setActionLoading(true);
    setFeedback(null);
    setConflictError(null);

    try {
      const res = await fetch(`/api/admin/products/${selectedProduct.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          concurrencyToken: selectedProduct.concurrency_token,
          category: formCategory,
          externalStoreUrl: formExternalStoreUrl,
          isSubsidiaryFlagship: formIsSubsidiaryFlagship,
          title: formTitle,
          tagline: formTagline,
          description: formDescription,
          pricingNote: formPricingNote.trim() || null,
          displayOrder: formDisplayOrder,
          isVisible: formIsVisible,
        }),
      });

      if (res.status === 409) {
        const data = await res.json();
        setConflictError(data.error || 'Conflict: Concurrency token mismatch.');
        return;
      }

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update product draft');
      }

      setFeedback({ type: 'success', message: `Draft updated for '${formTitle}'! Click Publish when ready.` });
      setIsEditModalOpen(false);
      fetchSessionAndProducts();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handlePublish = async (product: ProductItem) => {
    setActionLoading(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/products/${product.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: product.concurrency_token }),
      });

      if (res.status === 409) {
        setFeedback({ type: 'error', message: 'Publish Conflict: Record was modified by another session. Please reload.' });
        fetchSessionAndProducts();
        return;
      }

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to publish product');
      }

      setFeedback({ type: 'success', message: `Product '${product.draft_title}' is now PUBLISHED and live!` });
      fetchSessionAndProducts();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDiscard = async (product: ProductItem) => {
    if (!confirm(`Discard all draft changes for '${product.draft_title}'?`)) return;
    setActionLoading(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/products/${product.id}/discard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: product.concurrency_token }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to discard draft changes');
      }

      setFeedback({ type: 'success', message: `Draft changes for '${product.draft_title}' discarded.` });
      fetchSessionAndProducts();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedProduct) return;
    setActionLoading(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/products/${selectedProduct.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: selectedProduct.concurrency_token }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete product');
      }

      setFeedback({ type: 'success', message: `Product '${selectedProduct.published_title}' deleted successfully.` });
      setIsDeleteModalOpen(false);
      fetchSessionAndProducts();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  // Filter & Search
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.draft_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.product_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter =
      selectedFilter === 'all' ||
      (selectedFilter === 'flagship' && p.is_subsidiary_flagship === 1) ||
      (selectedFilter === 'catalog' && p.is_subsidiary_flagship === 0);
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-brand-blue font-bold text-xs uppercase tracking-wider">
            <ShoppingBag className="w-4 h-4 text-brand-orange" />
            <span>Products CMS Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Digital Products &amp; Software Licensing
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Manage your digital products, Digital Hub catalog, software subscriptions, and external store links with draft/published isolation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchSessionAndProducts}
            className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-brand-blue hover:bg-slate-50 transition-all"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          {userRole === 'super_admin' && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-xs font-bold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-soft flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search products by title or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedFilter === 'all'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Products ({products.length})
          </button>
          <button
            onClick={() => setSelectedFilter('flagship')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedFilter === 'flagship'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Flagship Platforms
          </button>
          <button
            onClick={() => setSelectedFilter('catalog')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedFilter === 'catalog'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Catalog Categories
          </button>
        </div>
      </div>

      {/* Products List */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-brand-blue" />
          <span>Loading products...</span>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 space-y-3">
          <ShoppingBag className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-sm">No products found</p>
          <p className="text-xs text-slate-400">Try adjusting your search criteria or create a new product.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className={`bg-white rounded-2xl border transition-all flex flex-col justify-between shadow-soft hover:shadow-card ${
                product.has_unpublished_changes
                  ? 'border-amber-300 ring-2 ring-amber-100'
                  : 'border-slate-200'
              }`}
            >
              {/* Card Header */}
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {product.is_subsidiary_flagship === 1 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 text-brand-blue text-xs font-bold uppercase tracking-wider">
                        <Store className="w-3.5 h-3.5 text-brand-orange" />
                        <span>Flagship Platform</span>
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                        {product.category}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {product.has_unpublished_changes === 1 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold border border-amber-200">
                        Draft Changes
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                        Published
                      </span>
                    )}

                    {product.draft_is_visible === 1 ? (
                      <span className="text-emerald-600" title="Visible on live site">
                        <Eye className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span className="text-slate-400" title="Hidden from live site">
                        <EyeOff className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg leading-snug">
                    {product.draft_title}
                  </h3>
                  <p className="text-xs font-semibold text-brand-ocean mt-0.5">
                    {product.draft_tagline}
                  </p>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {product.draft_description}
                </p>

                {/* External Store Link & Pricing Note */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="font-semibold text-slate-500">Store URL:</span>
                    <a
                      href={product.external_store_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-blue hover:underline font-mono text-[11px] truncate max-w-[220px]"
                    >
                      {product.external_store_url}
                    </a>
                  </div>
                  {product.draft_pricing_note && (
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                      {product.draft_pricing_note}
                    </span>
                  )}
                </div>

                {/* Concurrency Token & Order */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>Order: #{product.draft_display_order}</span>
                  <span className="font-mono text-[10px] truncate max-w-[150px]">
                    Token: {product.concurrency_token ? product.concurrency_token.substring(0, 8) + '...' : 'none'}
                  </span>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 bg-slate-50/80 rounded-b-2xl border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(product)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-brand-blue hover:border-brand-blue text-xs font-bold transition-all shadow-sm"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  {userRole === 'super_admin' && (
                    <button
                      onClick={() => openDeleteModal(product)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                      title="Delete Product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {product.has_unpublished_changes === 1 && (
                    <>
                      <button
                        onClick={() => handleDiscard(product)}
                        disabled={actionLoading}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-all"
                        title="Discard draft changes"
                      >
                        Discard
                      </button>

                      {userRole === 'super_admin' && (
                        <button
                          onClick={() => handlePublish(product)}
                          disabled={actionLoading}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Publish</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 sm:p-8 space-y-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-brand-orange" />
                <h2 className="text-xl font-extrabold text-slate-900">Create New Product</h2>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Product Code (Slug)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. digitalhub-flagship"
                    value={formProductCode}
                    onChange={(e) => setFormProductCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category Label</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Operating Systems & Office"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Windows & Microsoft 365 Suites"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tagline / Subtitle</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Authentic OS & Productivity Licensing"
                  value={formTagline}
                  onChange={(e) => setFormTagline(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Explain product licenses and specifications..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">External Store URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://digitalhub.lk"
                    value={formExternalStoreUrl}
                    onChange={(e) => setFormExternalStoreUrl(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pricing / Badge Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. From LKR 4,500"
                    value={formPricingNote}
                    onChange={(e) => setFormPricingNote(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Flagship Platform?</label>
                  <select
                    value={formIsSubsidiaryFlagship}
                    onChange={(e) => setFormIsSubsidiaryFlagship(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  >
                    <option value={0}>Standard Catalog</option>
                    <option value={1}>Flagship Subsidiary</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={formDisplayOrder}
                    onChange={(e) => setFormDisplayOrder(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Visibility</label>
                  <select
                    value={formIsVisible}
                    onChange={(e) => setFormIsVisible(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  >
                    <option value={1}>Visible</option>
                    <option value={0}>Hidden</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-xs font-bold shadow-md transition-all disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{actionLoading ? 'Creating...' : 'Save New Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 sm:p-8 space-y-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-brand-blue" />
                <h2 className="text-xl font-extrabold text-slate-900">
                  Edit Product Draft: {selectedProduct.product_code}
                </h2>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {conflictError && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
                <span>{conflictError}</span>
                <button
                  onClick={fetchSessionAndProducts}
                  className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[11px] font-bold"
                >
                  Reload Page
                </button>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category Label</label>
                <input
                  type="text"
                  required
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Draft Product Title</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Draft Tagline / Subtitle</label>
                <input
                  type="text"
                  required
                  value={formTagline}
                  onChange={(e) => setFormTagline(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Draft Description</label>
                <textarea
                  rows={3}
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">External Store URL</label>
                  <input
                    type="url"
                    required
                    value={formExternalStoreUrl}
                    onChange={(e) => setFormExternalStoreUrl(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pricing / Badge Note (Optional)</label>
                  <input
                    type="text"
                    value={formPricingNote}
                    onChange={(e) => setFormPricingNote(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Flagship Platform?</label>
                  <select
                    value={formIsSubsidiaryFlagship}
                    onChange={(e) => setFormIsSubsidiaryFlagship(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  >
                    <option value={0}>Standard Catalog</option>
                    <option value={1}>Flagship Subsidiary</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={formDisplayOrder}
                    onChange={(e) => setFormDisplayOrder(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Visibility</label>
                  <select
                    value={formIsVisible}
                    onChange={(e) => setFormIsVisible(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  >
                    <option value={1}>Visible</option>
                    <option value={0}>Hidden</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white text-xs font-bold shadow-md transition-all disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{actionLoading ? 'Saving...' : 'Save Draft Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {isDeleteModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="font-extrabold text-slate-900 text-lg">Delete Product</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete <strong className="text-slate-900">{selectedProduct.published_title}</strong>? This action will permanently remove the record and cannot be undone.
            </p>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md transition-all disabled:opacity-50"
              >
                {actionLoading ? 'Deleting...' : 'Delete Product'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
