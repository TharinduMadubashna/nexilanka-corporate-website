'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BookOpen,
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
  Layers,
  Sparkles,
  Tag,
  Eye,
  EyeOff,
  User,
  Clock,
  Calendar,
  FileText,
} from 'lucide-react';
import { MarkdownArticleRenderer } from '@/components/MarkdownArticleRenderer';
import { MediaPickerModal } from '@/components/MediaPickerModal';

interface ArticleAdminItem {
  id: number;
  slug: string;
  category: string;
  read_time: string;
  author_name: string;
  published_title: string;
  published_excerpt: string;
  published_content_markdown: string;
  published_tags: string[];
  published_featured_image: string;
  published_meta_title: string;
  published_meta_description: string;
  published_at: string | null;
  published_is_visible: number;
  draft_title: string;
  draft_excerpt: string;
  draft_content_markdown: string;
  draft_tags: string[];
  draft_featured_image: string;
  draft_meta_title: string;
  draft_meta_description: string;
  draft_is_visible: number;
  has_unpublished_changes: number;
  concurrency_token: string;
  last_published_at: string | null;
  draft_updated_at: string | null;
}

export default function ArticlesAdminPage() {
  const [articles, setArticles] = useState<ArticleAdminItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [userRole, setUserRole] = useState<'super_admin' | 'editor'>('editor');

  // Modal States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<ArticleAdminItem | null>(null);
  const [showMarkdownPreview, setShowMarkdownPreview] = useState(false);

  // Form Fields
  const [formSlug, setFormSlug] = useState('');
  const [formCategory, setFormCategory] = useState('Engineering');
  const [formReadTime, setFormReadTime] = useState('5 min read');
  const [formAuthorName, setFormAuthorName] = useState('Nexilanka Engineering Desk');
  const [formTitle, setFormTitle] = useState('');
  const [formExcerpt, setFormExcerpt] = useState('');
  const [formContentMarkdown, setFormContentMarkdown] = useState('');
  const [formTagsText, setFormTagsText] = useState('');
  const [formFeaturedImage, setFormFeaturedImage] = useState('');
  const [formMetaTitle, setFormMetaTitle] = useState('');
  const [formMetaDescription, setFormMetaDescription] = useState('');
  const [formIsVisible, setFormIsVisible] = useState<number>(1);

  // Status & Feedback
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  const fetchSessionAndArticles = async () => {
    setIsLoading(true);
    try {
      const meRes = await fetch('/api/admin/auth/me');
      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData?.user?.role) setUserRole(meData.user.role);
      }

      const res = await fetch('/api/admin/articles');
      if (res.ok) {
        const data = await res.json();
        setArticles(data.articles || []);
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to connect to admin articles API.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndArticles();
  }, []);

  const openCreateModal = () => {
    setFormSlug('');
    setFormCategory('Engineering');
    setFormReadTime('5 min read');
    setFormAuthorName('Nexilanka Engineering Desk');
    setFormTitle('');
    setFormExcerpt('');
    setFormContentMarkdown('');
    setFormTagsText('');
    setFormFeaturedImage('');
    setFormMetaTitle('');
    setFormMetaDescription('');
    setFormIsVisible(1);
    setConflictError(null);
    setShowMarkdownPreview(false);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (art: ArticleAdminItem) => {
    setSelectedArticle(art);
    setFormSlug(art.slug);
    setFormCategory(art.category || 'Engineering');
    setFormReadTime(art.read_time || '5 min read');
    setFormAuthorName(art.author_name || 'Nexilanka Engineering Desk');
    setFormTitle(art.draft_title);
    setFormExcerpt(art.draft_excerpt);
    setFormContentMarkdown(art.draft_content_markdown || '');
    setFormTagsText((art.draft_tags || []).join(', '));
    setFormFeaturedImage(art.draft_featured_image || '');
    setFormMetaTitle(art.draft_meta_title || '');
    setFormMetaDescription(art.draft_meta_description || '');
    setFormIsVisible(art.draft_is_visible);
    setConflictError(null);
    setShowMarkdownPreview(false);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (art: ArticleAdminItem) => {
    setSelectedArticle(art);
    setConflictError(null);
    setIsDeleteModalOpen(true);
  };

  const handleTitleChangeForCreate = (title: string) => {
    setFormTitle(title);
    if (!formSlug) {
      const generated = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      setFormSlug(generated);
    }
  };

  // Helper to parse tags
  const parseTags = (text: string): string[] => {
    return text
      .split(/[\n,]/)
      .map((t) => t.trim())
      .filter(Boolean);
  };

  // 1. Create Article
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setConflictError(null);

    try {
      const payload = {
        slug: formSlug.trim(),
        category: formCategory.trim(),
        readTime: formReadTime.trim(),
        authorName: formAuthorName.trim(),
        title: formTitle.trim(),
        excerpt: formExcerpt.trim(),
        contentMarkdown: formContentMarkdown.trim(),
        tags: parseTags(formTagsText),
        featuredImage: formFeaturedImage.trim(),
        metaTitle: formMetaTitle.trim(),
        metaDescription: formMetaDescription.trim(),
        isVisible: formIsVisible,
      };

      const res = await fetch('/api/admin/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create article');
      }

      setFeedback({ type: 'success', message: `Article '${formTitle}' created successfully.` });
      setIsCreateModalOpen(false);
      await fetchSessionAndArticles();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  // 2. Save Draft Changes
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedArticle) return;
    setActionLoading(true);
    setConflictError(null);

    try {
      const payload = {
        category: formCategory.trim(),
        readTime: formReadTime.trim(),
        authorName: formAuthorName.trim(),
        title: formTitle.trim(),
        excerpt: formExcerpt.trim(),
        contentMarkdown: formContentMarkdown.trim(),
        tags: parseTags(formTagsText),
        featuredImage: formFeaturedImage.trim(),
        metaTitle: formMetaTitle.trim(),
        metaDescription: formMetaDescription.trim(),
        isVisible: formIsVisible,
        concurrencyToken: selectedArticle.concurrency_token,
      };

      const res = await fetch(`/api/admin/articles/${selectedArticle.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409 || data.code === 'CONCURRENCY_CONFLICT') {
          setConflictError(data.error || 'Concurrency conflict detected. Reloading data.');
          await fetchSessionAndArticles();
          return;
        }
        throw new Error(data.error || 'Failed to update article draft');
      }

      setFeedback({ type: 'success', message: `Draft changes for '${formTitle}' saved successfully.` });
      setIsEditModalOpen(false);
      await fetchSessionAndArticles();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  // 3. Publish Draft
  const handlePublish = async (art: ArticleAdminItem) => {
    setActionLoading(true);
    setConflictError(null);

    try {
      const res = await fetch(`/api/admin/articles/${art.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: art.concurrency_token }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409 || data.code === 'CONCURRENCY_CONFLICT') {
          setConflictError(data.error || 'Conflict detected during publishing. Reloaded latest.');
          await fetchSessionAndArticles();
          return;
        }
        throw new Error(data.error || 'Failed to publish article');
      }

      setFeedback({ type: 'success', message: `Article '${art.draft_title}' is now LIVE on public Insights!` });
      await fetchSessionAndArticles();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  // 4. Discard Draft Changes
  const handleDiscard = async (art: ArticleAdminItem) => {
    if (!confirm(`Are you sure you want to discard unpublished draft edits for '${art.draft_title}'?`)) {
      return;
    }
    setActionLoading(true);
    setConflictError(null);

    try {
      const res = await fetch(`/api/admin/articles/${art.id}/discard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: art.concurrency_token }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409 || data.code === 'CONCURRENCY_CONFLICT') {
          setConflictError(data.error || 'Conflict detected while discarding draft.');
          await fetchSessionAndArticles();
          return;
        }
        throw new Error(data.error || 'Failed to discard draft');
      }

      setFeedback({ type: 'success', message: `Unpublished draft changes for '${art.published_title}' discarded.` });
      await fetchSessionAndArticles();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  // 5. Delete Article
  const handleDeleteSubmit = async () => {
    if (!selectedArticle) return;
    setActionLoading(true);

    try {
      const res = await fetch(`/api/admin/articles/${selectedArticle.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: selectedArticle.concurrency_token }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409 || data.code === 'CONCURRENCY_CONFLICT') {
          setConflictError(data.error || 'Conflict detected while deleting article.');
          await fetchSessionAndArticles();
          return;
        }
        throw new Error(data.error || 'Failed to delete article');
      }

      setFeedback({ type: 'success', message: `Article '${selectedArticle.published_title}' deleted successfully.` });
      setIsDeleteModalOpen(false);
      await fetchSessionAndArticles();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  // Filtered Articles
  const filteredArticles = articles.filter((art) => {
    const matchesCat =
      selectedCategory === 'all' || art.category.toLowerCase() === selectedCategory.toLowerCase();
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      art.draft_title.toLowerCase().includes(q) ||
      art.published_title.toLowerCase().includes(q) ||
      art.slug.toLowerCase().includes(q) ||
      art.author_name.toLowerCase().includes(q) ||
      art.category.toLowerCase().includes(q) ||
      art.draft_tags.some((t) => t.toLowerCase().includes(q));

    return matchesCat && matchesSearch;
  });

  const categories = ['all', 'Engineering', 'Licensing', 'UI/UX Design', 'Cloud & Security'];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-cyan-50 text-cyan-700">
              <BookOpen className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-brand-dark">Insights & Blog Articles</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-800 border border-cyan-200">
              {articles.length} Total
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Publish engineering whitepapers, digital transformation articles, and technology perspectives to the public Insights portal.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchSessionAndArticles()}
            disabled={isLoading || actionLoading}
            className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            title="Refresh articles"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white font-semibold text-xs sm:text-sm shadow-md transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Article</span>
          </button>
        </div>
      </div>

      {/* Feedback Messages */}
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

      {conflictError && (
        <div className="p-4 rounded-xl bg-amber-50 text-amber-900 border border-amber-300 text-sm flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="font-semibold">Optimistic Concurrency Conflict Detected:</strong>
            <p className="text-xs">{conflictError}</p>
          </div>
        </div>
      )}

      {/* Controls: Search & Category Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-soft">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, tag, slug, author..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                selectedCategory === cat
                  ? 'bg-brand-blue text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Listing */}
      {isLoading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
          <p className="text-sm text-slate-500">Loading articles catalog...</p>
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300 p-8 space-y-3">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">No articles match your query</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search keywords or category filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {filteredArticles.map((art) => {
            const hasUnpublished = art.has_unpublished_changes === 1;
            const isLive = art.published_is_visible === 1;

            return (
              <div
                key={art.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-soft hover:border-slate-300 transition-all flex flex-col md:flex-row justify-between gap-6"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-brand-blue border border-blue-100">
                      {art.category}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">/{art.slug}</span>

                    {hasUnpublished ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <Sparkles className="w-3 h-3" />
                        <span>Unpublished Edits</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Published</span>
                      </span>
                    )}

                    {!isLive && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500">
                        <EyeOff className="w-3 h-3" />
                        <span>Hidden</span>
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-brand-dark leading-snug">
                      {art.draft_title}
                    </h3>
                    {hasUnpublished && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        <strong className="text-slate-500">Live Title:</strong> {art.published_title}
                      </p>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 line-clamp-2">
                    {art.draft_excerpt}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>{art.author_name}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{art.read_time}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-slate-400" />
                      <span>{art.draft_tags.length} tags: {art.draft_tags.slice(0, 3).join(', ')}</span>
                    </span>
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-row md:flex-col justify-end gap-2 border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-6 shrink-0">
                  <button
                    onClick={() => openEditModal(art)}
                    disabled={actionLoading}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Draft</span>
                  </button>

                  {hasUnpublished && (
                    <>
                      <button
                        onClick={() => handlePublish(art)}
                        disabled={actionLoading}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-sm"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Publish Changes</span>
                      </button>

                      <button
                        onClick={() => handleDiscard(art)}
                        disabled={actionLoading}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold border border-amber-200 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Discard Draft</span>
                      </button>
                    </>
                  )}

                  <Link
                    href={`/insights/${art.slug}`}
                    target="_blank"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Public</span>
                  </Link>

                  {userRole === 'super_admin' && (
                    <button
                      onClick={() => openDeleteModal(art)}
                      disabled={actionLoading}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 sm:p-8 space-y-6 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-brand-dark">Create New Article</h2>
                <p className="text-xs text-slate-500">Draft an engineering insight or corporate thought leadership article.</p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Article Title *</label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => handleTitleChangeForCreate(e.target.value)}
                    placeholder="e.g. Next-Gen Cloud Architecture"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">URL Slug *</label>
                  <input
                    type="text"
                    required
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
                    placeholder="next-gen-cloud-architecture"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Licensing">Licensing</option>
                    <option value="UI/UX Design">UI/UX Design</option>
                    <option value="Cloud & Security">Cloud & Security</option>
                    <option value="Strategy">Strategy</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Read Time *</label>
                  <input
                    type="text"
                    required
                    value={formReadTime}
                    onChange={(e) => setFormReadTime(e.target.value)}
                    placeholder="5 min read"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Author Name *</label>
                  <input
                    type="text"
                    required
                    value={formAuthorName}
                    onChange={(e) => setFormAuthorName(e.target.value)}
                    placeholder="Nexilanka Engineering Desk"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Excerpt / Summary *</label>
                <textarea
                  required
                  rows={2}
                  value={formExcerpt}
                  onChange={(e) => setFormExcerpt(e.target.value)}
                  placeholder="A concise synopsis of the article for cards and search snippets..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Content Body (Markdown) *</label>
                  <button
                    type="button"
                    onClick={() => setShowMarkdownPreview(!showMarkdownPreview)}
                    className="text-xs text-brand-blue font-semibold hover:underline"
                  >
                    {showMarkdownPreview ? 'Edit Raw Markdown' : 'Preview Formatted'}
                  </button>
                </div>
                {showMarkdownPreview ? (
                  <div className="border border-slate-200 rounded-lg p-4 max-h-60 overflow-y-auto bg-slate-50">
                    <MarkdownArticleRenderer content={formContentMarkdown || '# Preview\n\nEnter markdown text to preview.'} />
                  </div>
                ) : (
                  <textarea
                    rows={8}
                    value={formContentMarkdown}
                    onChange={(e) => setFormContentMarkdown(e.target.value)}
                    placeholder="# Main Heading&#10;&#10;Write markdown article content here..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={formTagsText}
                    onChange={(e) => setFormTagsText(e.target.value)}
                    placeholder="Next.js, Architecture, Cloud, DevOps"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Featured Image URL</label>
                    <button
                      type="button"
                      onClick={() => setIsMediaPickerOpen(true)}
                      className="text-xs font-semibold text-brand-blue hover:underline flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" /> Browse Library
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={formFeaturedImage}
                      onChange={(e) => setFormFeaturedImage(e.target.value)}
                      placeholder="/assets/insights/banner.webp"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                    />
                    <button
                      type="button"
                      onClick={() => setIsMediaPickerOpen(true)}
                      className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 whitespace-nowrap"
                    >
                      Select
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">SEO Meta Title</label>
                  <input
                    type="text"
                    value={formMetaTitle}
                    onChange={(e) => setFormMetaTitle(e.target.value)}
                    placeholder="Auto-generated if left empty"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">SEO Meta Description</label>
                  <input
                    type="text"
                    value={formMetaDescription}
                    onChange={(e) => setFormMetaDescription(e.target.value)}
                    placeholder="Defaults to excerpt if left empty"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="createIsVisible"
                  checked={formIsVisible === 1}
                  onChange={(e) => setFormIsVisible(e.target.checked ? 1 : 0)}
                  className="rounded text-brand-blue focus:ring-brand-blue"
                />
                <label htmlFor="createIsVisible" className="text-xs font-semibold text-slate-700">
                  Visible in public listings
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white text-xs font-semibold shadow-md transition-all flex items-center gap-1.5"
                >
                  {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>Create Article</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditModalOpen && selectedArticle && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 sm:p-8 space-y-6 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-brand-dark">Edit Article Draft</h2>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    /{selectedArticle.slug}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  OCC Token: <span className="font-mono text-[10px]">{selectedArticle.concurrency_token.slice(0, 8)}...</span>
                </p>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Article Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Licensing">Licensing</option>
                    <option value="UI/UX Design">UI/UX Design</option>
                    <option value="Cloud & Security">Cloud & Security</option>
                    <option value="Strategy">Strategy</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Read Time *</label>
                  <input
                    type="text"
                    required
                    value={formReadTime}
                    onChange={(e) => setFormReadTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Author Name *</label>
                  <input
                    type="text"
                    required
                    value={formAuthorName}
                    onChange={(e) => setFormAuthorName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Excerpt / Summary *</label>
                <textarea
                  required
                  rows={2}
                  value={formExcerpt}
                  onChange={(e) => setFormExcerpt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Content Body (Markdown) *</label>
                  <button
                    type="button"
                    onClick={() => setShowMarkdownPreview(!showMarkdownPreview)}
                    className="text-xs text-brand-blue font-semibold hover:underline"
                  >
                    {showMarkdownPreview ? 'Edit Raw Markdown' : 'Preview Formatted'}
                  </button>
                </div>
                {showMarkdownPreview ? (
                  <div className="border border-slate-200 rounded-lg p-4 max-h-60 overflow-y-auto bg-slate-50">
                    <MarkdownArticleRenderer content={formContentMarkdown || '# Preview\n\nNo content.'} />
                  </div>
                ) : (
                  <textarea
                    rows={8}
                    value={formContentMarkdown}
                    onChange={(e) => setFormContentMarkdown(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={formTagsText}
                    onChange={(e) => setFormTagsText(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Featured Image URL</label>
                    <button
                      type="button"
                      onClick={() => setIsMediaPickerOpen(true)}
                      className="text-xs font-semibold text-brand-blue hover:underline flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" /> Browse Library
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={formFeaturedImage}
                      onChange={(e) => setFormFeaturedImage(e.target.value)}
                      placeholder="/assets/insights/banner.webp"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                    />
                    <button
                      type="button"
                      onClick={() => setIsMediaPickerOpen(true)}
                      className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 whitespace-nowrap"
                    >
                      Select
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">SEO Meta Title</label>
                  <input
                    type="text"
                    value={formMetaTitle}
                    onChange={(e) => setFormMetaTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">SEO Meta Description</label>
                  <input
                    type="text"
                    value={formMetaDescription}
                    onChange={(e) => setFormMetaDescription(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="editIsVisible"
                  checked={formIsVisible === 1}
                  onChange={(e) => setFormIsVisible(e.target.checked ? 1 : 0)}
                  className="rounded text-brand-blue focus:ring-brand-blue"
                />
                <label htmlFor="editIsVisible" className="text-xs font-semibold text-slate-700">
                  Visible in public listings
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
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
                  className="px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white text-xs font-semibold shadow-md transition-all flex items-center gap-1.5"
                >
                  {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>Save Draft Edits</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {isDeleteModalOpen && selectedArticle && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-2 rounded-xl bg-rose-100">
                <Trash2 className="w-5 h-5" />
              </span>
              <h3 className="text-lg font-bold text-brand-dark">Delete Article?</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete <strong className="text-slate-800">&quot;{selectedArticle.published_title}&quot;</strong>? This action will permanently remove it from both draft and live public listings.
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

      {/* Media Picker Modal */}
      <MediaPickerModal
        isOpen={isMediaPickerOpen}
        onClose={() => setIsMediaPickerOpen(false)}
        onSelect={(url) => {
          setFormFeaturedImage(url);
          setIsMediaPickerOpen(false);
        }}
      />
    </div>
  );
}
