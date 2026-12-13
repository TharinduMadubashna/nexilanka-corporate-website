'use client';

import React, { useState, useEffect } from 'react';
import {
  ImageIcon,
  Upload,
  Search,
  Filter,
  Grid,
  List,
  Copy,
  Check,
  Trash2,
  Edit3,
  ExternalLink,
  Eye,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  X,
  FileText,
  Calendar,
  Layers,
} from 'lucide-react';
import { MediaItem } from '@/lib/cms/media';
import { getClientCsrfToken } from '@/lib/auth/csrfClient';

export default function MediaAdminPage() {
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [mimeFilter, setMimeFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modals
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isUsageModalOpen, setIsUsageModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);
  const [selectedUsages, setSelectedUsages] = useState<any[]>([]);

  // Form states
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadAltText, setUploadAltText] = useState('');
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [editAltText, setEditAltText] = useState('');

  // Action status
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const fetchMedia = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (mimeFilter !== 'all') params.set('mimeType', mimeFilter);
      params.set('page', currentPage.toString());
      params.set('limit', '20');

      const res = await fetch(`/api/admin/media?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setMediaItems(data.items || data.media || []);
        setTotalPages(data.pagination?.totalPages || data.totalPages || 1);
        setTotalItems(data.pagination?.total || data.total || 0);
      } else {
        const errData = await res.json().catch(() => null);
        setFeedback({
          type: 'error',
          message: errData?.error || `Failed to fetch media assets (HTTP ${res.status}).`,
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to connect to media API.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, [searchQuery, mimeFilter, currentPage]);

  const handleCopyUrl = (item: MediaItem) => {
    navigator.clipboard.writeText(item.file_path);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openPreviewModal = (item: MediaItem) => {
    setSelectedItem(item);
    setIsPreviewModalOpen(true);
  };

  const openEditModal = (item: MediaItem) => {
    setSelectedItem(item);
    setEditAltText(item.alt_text || '');
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (item: MediaItem) => {
    setSelectedItem(item);
    setIsDeleteModalOpen(true);
  };

  const openUsageModal = async (item: MediaItem) => {
    setSelectedItem(item);
    setIsUsageModalOpen(true);
    try {
      const res = await fetch(`/api/admin/media/${item.id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedUsages(data.media?.usages || []);
      }
    } catch {
      setSelectedUsages([]);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;

    setActionLoading(true);
    setFeedback(null);

    try {
      const csrfToken = await getClientCsrfToken();

      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('altText', uploadAltText);

      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to upload image.');
      }

      setFeedback({ type: 'success', message: `Image '${uploadFile.name}' successfully uploaded and indexed.` });
      setIsUploadModalOpen(false);
      setUploadFile(null);
      setUploadPreview(null);
      setUploadAltText('');
      await fetchMedia();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    setActionLoading(true);
    try {
      const csrfToken = await getClientCsrfToken();

      const res = await fetch(`/api/admin/media/${selectedItem.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ altText: editAltText }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update alt text.');
      }

      setFeedback({ type: 'success', message: 'Alt text updated successfully.' });
      setIsEditModalOpen(false);
      await fetchMedia();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSubmit = async () => {
    if (!selectedItem) return;

    setActionLoading(true);
    try {
      const csrfToken = await getClientCsrfToken();

      const res = await fetch(`/api/admin/media/${selectedItem.id}`, {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrfToken },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete media file.');
      }

      setFeedback({ type: 'success', message: `File '${selectedItem.original_name}' deleted successfully.` });
      setIsDeleteModalOpen(false);
      await fetchMedia();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-soft">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-50 text-purple-700">
              <ImageIcon className="w-5 h-5" />
            </span>
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-brand-dark">Media Library Management</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">
              {totalItems} Files
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Secure asset repository supporting JPEG, PNG, and WebP images up to 5 MB with usage tracking and alt text metadata.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchMedia()}
            disabled={isLoading || actionLoading}
            className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            title="Refresh library"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white font-semibold text-xs sm:text-sm shadow-md transition-all shrink-0"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Media</span>
          </button>
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-soft">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by filename or alt text..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-1 overflow-x-auto max-w-full">
            {['all', 'image/jpeg', 'image/png', 'image/webp'].map((type) => (
              <button
                key={type}
                onClick={() => setMimeFilter(type)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase transition-all ${
                  mimeFilter === type
                    ? 'bg-brand-blue text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {type === 'all' ? 'All' : type.replace('image/', '')}
              </button>
            ))}
          </div>

          <div className="flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md ${viewMode === 'grid' ? 'bg-white shadow-sm text-brand-blue' : 'text-slate-400'}`}
              title="Grid View"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md ${viewMode === 'list' ? 'bg-white shadow-sm text-brand-blue' : 'text-slate-400'}`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Media Catalog View */}
      {isLoading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
          <p className="text-sm text-slate-500">Loading media files...</p>
        </div>
      ) : feedback?.type === 'error' && mediaItems.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-rose-200 p-8 space-y-3">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">Failed to Load Media Assets</h3>
          <p className="text-xs text-rose-600 max-w-sm mx-auto">{feedback.message}</p>
          <button
            onClick={() => fetchMedia()}
            className="mt-3 px-4 py-2 bg-brand-blue text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Connection</span>
          </button>
        </div>
      ) : mediaItems.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-300 p-8 space-y-3">
          <ImageIcon className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">No media assets found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Upload images to make them available across all pages, articles, and product showcases.
          </p>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="mt-2 px-4 py-2 bg-brand-blue text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
          >
            Upload Image
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {mediaItems.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-soft hover:shadow-card hover:border-slate-300 transition-all flex flex-col justify-between group"
            >
              <div
                onClick={() => openPreviewModal(item)}
                className="relative aspect-square bg-slate-50 flex items-center justify-center p-3 cursor-pointer overflow-hidden"
              >
                <img
                  src={item.file_path}
                  alt={item.alt_text || item.original_name}
                  className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white/90 text-slate-700 shadow-sm border border-slate-200 backdrop-blur-sm">
                  {item.mime_type.replace('image/', '')}
                </span>

                {item.usage_count > 0 ? (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      openUsageModal(item);
                    }}
                    className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-brand-blue border border-blue-200 hover:bg-blue-200 cursor-pointer shadow-sm"
                  >
                    {item.usage_count} in use
                  </span>
                ) : (
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500">
                    Unused
                  </span>
                )}
              </div>

              <div className="p-3 border-t border-slate-100 space-y-1.5">
                <p className="text-xs font-bold text-brand-dark truncate" title={item.original_name}>
                  {item.original_name}
                </p>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    {item.width && item.height ? `${item.width}×${item.height} • ` : ''}
                    {(item.file_size / 1024).toFixed(0)} KB
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleCopyUrl(item)}
                    className="p-1 text-slate-400 hover:text-brand-blue rounded hover:bg-slate-50 transition-colors"
                    title="Copy URL"
                  >
                    {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(item)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-50"
                      title="Edit Alt Text"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => openDeleteModal(item)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-soft">
          <table className="w-full text-left text-xs border-collapse min-w-[650px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="p-4">Preview</th>
                <th className="p-4">Original Name</th>
                <th className="p-4">Type</th>
                <th className="p-4">Dimensions</th>
                <th className="p-4">Size</th>
                <th className="p-4">Usage</th>
                <th className="p-4">Uploaded</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mediaItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4">
                    <div
                      onClick={() => openPreviewModal(item)}
                      className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200 cursor-pointer"
                    >
                      <img src={item.file_path} alt="" className="max-w-full max-h-full object-contain" />
                    </div>
                  </td>
                  <td className="p-4 font-bold text-slate-800">
                    <p className="truncate max-w-xs">{item.original_name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{item.file_name}</p>
                  </td>
                  <td className="p-4 uppercase font-semibold text-slate-600">
                    {item.mime_type.replace('image/', '')}
                  </td>
                  <td className="p-4 text-slate-600">
                    {item.width && item.height ? `${item.width} × ${item.height}` : '—'}
                  </td>
                  <td className="p-4 text-slate-600">{(item.file_size / 1024).toFixed(0)} KB</td>
                  <td className="p-4">
                    {item.usage_count > 0 ? (
                      <button
                        onClick={() => openUsageModal(item)}
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-brand-blue border border-blue-200 hover:bg-blue-100"
                      >
                        {item.usage_count} references
                      </button>
                    ) : (
                      <span className="text-slate-400 text-[11px]">Unused</span>
                    )}
                  </td>
                  <td className="p-4 text-slate-500">
                    {new Date(item.created_at).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-right space-x-1">
                    <button
                      onClick={() => handleCopyUrl(item)}
                      className="p-1.5 text-slate-400 hover:text-brand-blue rounded hover:bg-slate-100"
                      title="Copy URL"
                    >
                      {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => openEditModal(item)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-100"
                      title="Edit"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => openDeleteModal(item)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-200 text-xs">
          <span className="text-slate-500">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-50 hover:bg-slate-50"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-50 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* UPLOAD MODAL */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-brand-dark">Upload Image Asset</h3>
              <button onClick={() => setIsUploadModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center hover:border-brand-blue transition-colors">
                {uploadPreview ? (
                  <div className="space-y-3">
                    <img src={uploadPreview} alt="" className="max-h-40 mx-auto rounded-lg object-contain shadow-sm" />
                    <p className="text-xs text-slate-600 font-medium truncate">{uploadFile?.name}</p>
                    <label className="text-xs text-brand-blue font-bold cursor-pointer hover:underline">
                      Select Another File
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setUploadFile(f);
                            setUploadPreview(URL.createObjectURL(f));
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <label className="cursor-pointer block space-y-2">
                    <Upload className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">Choose JPEG, PNG, or WebP</p>
                    <p className="text-[11px] text-slate-400">Strict maximum size: 5 MB</p>
                    <input
                      type="file"
                      required
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setUploadFile(f);
                          setUploadPreview(URL.createObjectURL(f));
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Alt Text (Accessibility &amp; SEO)</label>
                <input
                  type="text"
                  value={uploadAltText}
                  onChange={(e) => setUploadAltText(e.target.value)}
                  placeholder="Image description..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!uploadFile || actionLoading}
                  className="px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white text-xs font-semibold shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>{actionLoading ? 'Uploading...' : 'Upload Image'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL */}
      {isPreviewModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-brand-dark truncate max-w-md">{selectedItem.original_name}</h3>
                <p className="text-xs text-slate-400 font-mono">{selectedItem.file_path}</p>
              </div>
              <button onClick={() => setIsPreviewModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 flex items-center justify-center max-h-96 overflow-hidden border border-slate-100">
              <img src={selectedItem.file_path} alt={selectedItem.alt_text || ''} className="max-h-80 max-w-full object-contain" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl text-xs">
              <div>
                <span className="text-slate-400 block">Dimensions</span>
                <strong className="text-slate-800">{selectedItem.width} × {selectedItem.height} px</strong>
              </div>
              <div>
                <span className="text-slate-400 block">File Size</span>
                <strong className="text-slate-800">{(selectedItem.file_size / 1024).toFixed(1)} KB</strong>
              </div>
              <div>
                <span className="text-slate-400 block">Format</span>
                <strong className="text-slate-800 uppercase">{selectedItem.mime_type.replace('image/', '')}</strong>
              </div>
              <div>
                <span className="text-slate-400 block">References</span>
                <strong className="text-slate-800">{selectedItem.usage_count} in use</strong>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => handleCopyUrl(selectedItem)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                {copiedId === selectedItem.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy Public URL</span>
              </button>

              <button
                onClick={() => setIsPreviewModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-brand-blue text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-brand-dark">Edit Image Metadata</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Alt Text / Accessibility Label</label>
                <textarea
                  rows={3}
                  value={editAltText}
                  onChange={(e) => setEditAltText(e.target.value)}
                  placeholder="Describe the image content..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white text-xs font-semibold shadow-md transition-all"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* USAGE MODAL */}
      {isUsageModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-brand-blue" />
                <h3 className="text-base font-bold text-brand-dark">Content Usage Tracking</h3>
              </div>
              <button onClick={() => setIsUsageModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Media asset <strong className="text-slate-800">&quot;{selectedItem.original_name}&quot;</strong> is currently referenced by the following content records:
            </p>

            {selectedUsages.length === 0 ? (
              <div className="p-4 bg-slate-50 rounded-xl text-center text-xs text-slate-500">
                No explicit usage tracking records found in `media_usages`.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto border border-slate-200 rounded-xl">
                {selectedUsages.map((u: any) => (
                  <div key={u.id} className="p-3 text-xs flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 capitalize">{u.entity_type}</span>
                      <span className="text-slate-400 ml-2">ID: {u.entity_id}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] text-slate-600">
                      {u.field_name}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsUsageModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-brand-blue text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {isDeleteModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-2 rounded-xl bg-rose-100">
                <Trash2 className="w-5 h-5" />
              </span>
              <h3 className="text-lg font-bold text-brand-dark">Delete Media Asset?</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-slate-800">&quot;{selectedItem.original_name}&quot;</strong>?
              {selectedItem.usage_count > 0 && (
                <span className="block mt-2 font-bold text-rose-600">
                  ⚠️ This file is currently referenced by {selectedItem.usage_count} content element(s). Deletion will be rejected by the system until all references are removed.
                </span>
              )}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSubmit}
                disabled={actionLoading}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-md transition-all"
              >
                {actionLoading ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
