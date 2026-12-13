'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  Edit3,
  ExternalLink,
  CheckCircle2,
  Clock,
  Layers,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  X,
  Save,
  Send,
  RotateCcw,
} from 'lucide-react';

interface PageItem {
  id: number;
  slug: string;
  title: string;
  published_meta_title: string;
  published_meta_description: string;
  draft_meta_title: string;
  draft_meta_description: string;
  has_unpublished_changes: number;
  status: string;
  last_published_at: string;
  section_count: number;
}

export default function PageContentManager() {
  const [pages, setPages] = useState<PageItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPage, setSelectedPage] = useState<PageItem | null>(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [userRole, setUserRole] = useState<'super_admin' | 'editor'>('editor');

  // Edit modal fields
  const [editTitle, setEditTitle] = useState('');
  const [editMetaTitle, setEditMetaTitle] = useState('');
  const [editMetaDesc, setEditMetaDesc] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchPages = async () => {
    try {
      const res = await fetch('/api/admin/pages');
      const data = await res.json();
      if (data.success) {
        setPages(data.pages);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPages();
    fetch('/api/admin/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.authenticated) {
          setCsrfToken(data.csrfToken);
          setUserRole(data.user.role);
        }
      });
  }, []);

  const openEditModal = (page: PageItem) => {
    setSelectedPage(page);
    setEditTitle(page.title);
    setEditMetaTitle(page.draft_meta_title || page.published_meta_title);
    setEditMetaDesc(page.draft_meta_description || page.published_meta_description);
  };

  const handleSaveDraft = async () => {
    if (!selectedPage) return;
    setActionLoading(true);
    setNotification(null);

    try {
      const res = await fetch(`/api/admin/pages/${selectedPage.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          title: editTitle,
          draftMetaTitle: editMetaTitle,
          draftMetaDescription: editMetaDesc,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setNotification({ type: 'error', message: data.error || 'Failed to save draft' });
      } else {
        setNotification({ type: 'success', message: 'Page draft metadata saved successfully.' });
        fetchPages();
        setSelectedPage(null);
      }
    } catch {
      setNotification({ type: 'error', message: 'Network error saving draft.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedPage) return;
    setActionLoading(true);
    setNotification(null);

    try {
      const res = await fetch(`/api/admin/pages/${selectedPage.id}/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        setNotification({ type: 'error', message: data.error || 'Failed to publish page' });
      } else {
        setNotification({ type: 'success', message: `Page '${selectedPage.slug}' published successfully.` });
        fetchPages();
        setSelectedPage(null);
      }
    } catch {
      setNotification({ type: 'error', message: 'Network error publishing page.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDiscard = async () => {
    if (!selectedPage) return;
    setActionLoading(true);
    setNotification(null);

    try {
      const res = await fetch(`/api/admin/pages/${selectedPage.id}/discard`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        setNotification({ type: 'error', message: data.error || 'Failed to discard draft' });
      } else {
        setNotification({ type: 'success', message: 'Draft changes discarded; restored published metadata.' });
        fetchPages();
        setSelectedPage(null);
      }
    } catch {
      setNotification({ type: 'error', message: 'Network error discarding draft.' });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Page Content Manager</h2>
          <p className="text-xs text-slate-500">
            Manage page titles, SEO metadata, and modular section layout mapping across all 8 website routes.
          </p>
        </div>
        <Link
          href="/admin/sections"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white text-xs font-bold shadow-sm transition-all self-start sm:self-auto"
        >
          <Layers className="w-4 h-4 text-amber-400" />
          <span>Section Editor</span>
        </Link>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600" />
            )}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pages Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Route Path</th>
                <th className="py-3 px-4">Page Title</th>
                <th className="py-3 px-4">Sections</th>
                <th className="py-3 px-4">Draft Status</th>
                <th className="py-3 px-4">Last Published</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pages.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-brand-blue">
                    {p.slug}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800 max-w-xs truncate">
                    {p.title}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px]">
                      <Layers className="w-3 h-3 text-slate-500" />
                      <span>{p.section_count} sections</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    {p.has_unpublished_changes === 1 ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-[10px] border border-amber-200">
                        <Clock className="w-3 h-3 text-amber-600" />
                        <span>Draft Modified</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold text-[10px] border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Published In-Sync</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                    {p.last_published_at ? new Date(p.last_published_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2">
                    <a
                      href={`/api/admin/preview?slug=${p.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold transition-all"
                      title="Open draft preview"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </a>
                    <button
                      onClick={() => openEditModal(p)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-brand-blue text-slate-700 hover:text-brand-blue font-semibold transition-all"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Meta</span>
                    </button>
                    <Link
                      href={`/admin/sections?pageId=${p.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-all"
                    >
                      <span>Sections</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Page Metadata Modal */}
      {selectedPage && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand-blue" />
                <h3 className="text-base font-bold text-slate-900">
                  Edit Page: <code>{selectedPage.slug}</code>
                </h3>
              </div>
              <button
                onClick={() => setSelectedPage(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Internal Page Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-brand-blue focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Draft SEO Meta Title
                </label>
                <input
                  type="text"
                  value={editMetaTitle}
                  onChange={(e) => setEditMetaTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-brand-blue focus:outline-none"
                />
                <span className="text-[10px] text-slate-400">Published: {selectedPage.published_meta_title}</span>
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Draft SEO Meta Description
                </label>
                <textarea
                  rows={3}
                  value={editMetaDesc}
                  onChange={(e) => setEditMetaDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-brand-blue focus:outline-none"
                />
                <span className="text-[10px] text-slate-400">Published: {selectedPage.published_meta_description}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              {selectedPage.has_unpublished_changes === 1 ? (
                <button
                  type="button"
                  onClick={handleDiscard}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Discard Draft</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>

                {userRole === 'super_admin' && (
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-all"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Publish to Live</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
