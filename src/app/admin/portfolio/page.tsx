'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FolderKanban,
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
  Check,
  CheckCircle,
  Tag,
  Palette,
  Eye,
  EyeOff,
} from 'lucide-react';

interface PortfolioProjectItem {
  id: number;
  project_code: string;
  category: string;
  service_code: string;
  accent_color: string;
  mockup_preset: string;
  published_title: string;
  published_tagline: string;
  published_description: string;
  published_badge_label: string;
  published_tags: string[];
  published_deliverables: string[];
  published_stats: Array<{ label: string; value: string }>;
  published_display_order: number;
  published_is_visible: number;
  draft_title: string;
  draft_tagline: string;
  draft_description: string;
  draft_badge_label: string;
  draft_tags: string[];
  draft_deliverables: string[];
  draft_stats: Array<{ label: string; value: string }>;
  draft_display_order: number;
  draft_is_visible: number;
  has_unpublished_changes: number;
  concurrency_token: string;
  last_published_at: string | null;
  draft_updated_at: string | null;
}

export default function PortfolioAdminPage() {
  const [projects, setProjects] = useState<PortfolioProjectItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [userRole, setUserRole] = useState<'super_admin' | 'editor'>('editor');

  // Modal States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<PortfolioProjectItem | null>(null);

  // Form Fields
  const [formProjectCode, setFormProjectCode] = useState('');
  const [formCategory, setFormCategory] = useState('Web Development');
  const [formServiceCode, setFormServiceCode] = useState('web-development');
  const [formAccentColor, setFormAccentColor] = useState('#004B7A');
  const [formMockupPreset, setFormMockupPreset] = useState('browser');
  const [formBadgeLabel, setFormBadgeLabel] = useState('Concept Demo');
  const [formTitle, setFormTitle] = useState('');
  const [formTagline, setFormTagline] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formTagsText, setFormTagsText] = useState('');
  const [formDeliverablesText, setFormDeliverablesText] = useState('');
  const [formStatsText, setFormStatsText] = useState('');
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formIsVisible, setFormIsVisible] = useState<number>(1);

  // Status & Feedback
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  const fetchSessionAndProjects = async () => {
    setIsLoading(true);
    try {
      const meRes = await fetch('/api/admin/auth/me');
      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData?.user?.role) setUserRole(meData.user.role);
      }

      const res = await fetch('/api/admin/portfolio');
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to connect to admin portfolio API.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndProjects();
  }, []);

  const openCreateModal = () => {
    setFormProjectCode('');
    setFormCategory('Web Development');
    setFormServiceCode('web-development');
    setFormAccentColor('#004B7A');
    setFormMockupPreset('browser');
    setFormBadgeLabel('Concept Demo');
    setFormTitle('');
    setFormTagline('');
    setFormDescription('');
    setFormTagsText('');
    setFormDeliverablesText('');
    setFormStatsText('');
    setFormDisplayOrder(projects.length);
    setFormIsVisible(1);
    setConflictError(null);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (project: PortfolioProjectItem) => {
    setSelectedProject(project);
    setFormProjectCode(project.project_code);
    setFormCategory(project.category);
    setFormServiceCode(project.service_code);
    setFormAccentColor(project.accent_color);
    setFormMockupPreset(project.mockup_preset);
    setFormBadgeLabel(project.draft_badge_label);
    setFormTitle(project.draft_title);
    setFormTagline(project.draft_tagline);
    setFormDescription(project.draft_description);
    setFormTagsText(project.draft_tags.join(', '));
    setFormDeliverablesText(project.draft_deliverables.join('\n'));
    setFormStatsText(
      project.draft_stats.map((s) => `${s.label}: ${s.value}`).join('\n')
    );
    setFormDisplayOrder(project.draft_display_order);
    setFormIsVisible(project.draft_is_visible);
    setConflictError(null);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (project: PortfolioProjectItem) => {
    setSelectedProject(project);
    setIsDeleteModalOpen(true);
  };

  const parseStatsFromText = (text: string) => {
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, ...valParts] = line.split(':');
        return {
          label: (label || '').trim(),
          value: valParts.join(':').trim(),
        };
      })
      .filter((s) => s.label && s.value);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setFeedback(null);

    try {
      const tags = formTagsText.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
      const deliverables = formDeliverablesText.split('\n').map((s) => s.trim()).filter(Boolean);
      const stats = parseStatsFromText(formStatsText);

      const res = await fetch('/api/admin/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectCode: formProjectCode,
          category: formCategory,
          serviceCode: formServiceCode,
          accentColor: formAccentColor,
          mockupPreset: formMockupPreset,
          badgeLabel: formBadgeLabel,
          title: formTitle,
          tagline: formTagline,
          description: formDescription,
          tags,
          deliverables,
          stats,
          displayOrder: formDisplayOrder,
          isVisible: formIsVisible,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create portfolio project');
      }

      setFeedback({ type: 'success', message: `Portfolio project '${formTitle}' created successfully!` });
      setIsCreateModalOpen(false);
      fetchSessionAndProjects();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setActionLoading(true);
    setFeedback(null);
    setConflictError(null);

    try {
      const tags = formTagsText.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
      const deliverables = formDeliverablesText.split('\n').map((s) => s.trim()).filter(Boolean);
      const stats = parseStatsFromText(formStatsText);

      const res = await fetch(`/api/admin/portfolio/${selectedProject.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          concurrencyToken: selectedProject.concurrency_token,
          category: formCategory,
          serviceCode: formServiceCode,
          accentColor: formAccentColor,
          mockupPreset: formMockupPreset,
          badgeLabel: formBadgeLabel,
          title: formTitle,
          tagline: formTagline,
          description: formDescription,
          tags,
          deliverables,
          stats,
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
        throw new Error(data.error || 'Failed to update portfolio project draft');
      }

      setFeedback({ type: 'success', message: `Draft updated for '${formTitle}'! Click Publish when ready.` });
      setIsEditModalOpen(false);
      fetchSessionAndProjects();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handlePublish = async (project: PortfolioProjectItem) => {
    setActionLoading(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/portfolio/${project.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: project.concurrency_token }),
      });

      if (res.status === 409) {
        setFeedback({ type: 'error', message: 'Publish Conflict: Record was modified by another session. Please reload.' });
        fetchSessionAndProjects();
        return;
      }

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to publish project');
      }

      setFeedback({ type: 'success', message: `Project '${project.draft_title}' is now PUBLISHED and live!` });
      fetchSessionAndProjects();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDiscard = async (project: PortfolioProjectItem) => {
    if (!confirm(`Discard all draft changes for '${project.draft_title}'?`)) return;
    setActionLoading(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/portfolio/${project.id}/discard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: project.concurrency_token }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to discard draft changes');
      }

      setFeedback({ type: 'success', message: `Draft changes for '${project.draft_title}' discarded.` });
      fetchSessionAndProjects();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedProject) return;
    setActionLoading(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/portfolio/${selectedProject.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concurrencyToken: selectedProject.concurrency_token }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete portfolio project');
      }

      setFeedback({ type: 'success', message: `Project '${selectedProject.published_title}' deleted successfully.` });
      setIsDeleteModalOpen(false);
      fetchSessionAndProjects();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  // Filter & Search
  const filteredProjects = projects.filter((p) => {
    const matchesSearch =
      p.draft_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.project_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'all' || p.service_code === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const categories = [
    { id: 'all', label: 'All Services' },
    { id: 'web-development', label: 'Web Development' },
    { id: 'digital-marketing', label: 'Digital Marketing' },
    { id: 'graphic-design', label: 'Graphic Design' },
    { id: 'business-email', label: 'Business Email' },
    { id: 'it-cloud', label: 'IT Cloud Solutions' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-brand-blue font-bold text-xs uppercase tracking-wider">
            <FolderKanban className="w-4 h-4 text-brand-orange" />
            <span>Portfolio CMS Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Portfolio &amp; Concept Demonstrations
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Manage your corporate showcase projects, deliverables, tech tags, and metrics with dual-payload draft/published isolation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchSessionAndProjects}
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
              <span>Add New Project</span>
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
            placeholder="Search projects by title or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedCategory === cat.id
                  ? 'bg-brand-blue text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Projects List */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-brand-blue" />
          <span>Loading portfolio projects...</span>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 space-y-3">
          <FolderKanban className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-semibold text-sm">No portfolio projects found</p>
          <p className="text-xs text-slate-400">Try adjusting your search criteria or create a new project.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              className={`bg-white rounded-2xl border transition-all flex flex-col justify-between shadow-soft hover:shadow-card ${
                project.has_unpublished_changes
                  ? 'border-amber-300 ring-2 ring-amber-100'
                  : 'border-slate-200'
              }`}
            >
              {/* Card Header */}
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                      style={{ backgroundColor: project.accent_color }}
                      title={`Accent: ${project.accent_color}`}
                    />
                    <span className="text-[11px] font-bold text-brand-orange uppercase tracking-wider">
                      {project.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {project.has_unpublished_changes === 1 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold border border-amber-200">
                        Draft Changes
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                        Published
                      </span>
                    )}

                    {project.draft_is_visible === 1 ? (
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
                  <h3 className="font-extrabold text-slate-900 text-base leading-snug line-clamp-1">
                    {project.draft_title}
                  </h3>
                  <p className="text-xs font-semibold text-brand-ocean mt-0.5 line-clamp-1">
                    {project.draft_tagline}
                  </p>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {project.draft_description}
                </p>

                {/* Tech Tags */}
                <div className="flex flex-wrap gap-1 pt-1">
                  {project.draft_tags.slice(0, 3).map((tag, tIdx) => (
                    <span
                      key={tIdx}
                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                  {project.draft_tags.length > 3 && (
                    <span className="px-1.5 py-0.5 text-[10px] text-slate-400">
                      +{project.draft_tags.length - 3}
                    </span>
                  )}
                </div>

                {/* Metrics Summary */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                  <div>
                    <span className="font-medium text-slate-400">Scope:</span>{' '}
                    <span className="font-semibold text-slate-700">{project.draft_deliverables.length} Deliverables</span>
                  </div>
                  <div>
                    <span className="font-medium text-slate-400">Order:</span>{' '}
                    <span className="font-semibold text-slate-700">#{project.draft_display_order}</span>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 bg-slate-50/80 rounded-b-2xl border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(project)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-brand-blue hover:border-brand-blue text-xs font-bold transition-all shadow-sm"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  {userRole === 'super_admin' && (
                    <button
                      onClick={() => openDeleteModal(project)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all"
                      title="Delete Project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {project.has_unpublished_changes === 1 && (
                    <>
                      <button
                        onClick={() => handleDiscard(project)}
                        disabled={actionLoading}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-all"
                        title="Discard draft changes"
                      >
                        Discard
                      </button>

                      {userRole === 'super_admin' && (
                        <button
                          onClick={() => handlePublish(project)}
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
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-brand-orange" />
                <h2 className="text-xl font-extrabold text-slate-900">Create New Portfolio Project</h2>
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Project Code (Slug)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. aura-luxury-resorts"
                    value={formProjectCode}
                    onChange={(e) => setFormProjectCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Pillar Code</label>
                  <select
                    value={formServiceCode}
                    onChange={(e) => setFormServiceCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  >
                    <option value="web-development">Web Development</option>
                    <option value="digital-marketing">Digital Marketing</option>
                    <option value="graphic-design">Graphic Design</option>
                    <option value="business-email">Business Email</option>
                    <option value="it-cloud">IT Cloud Solutions</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category Label</label>
                  <input
                    type="text"
                    required
                    placeholder="Web Development"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Accent Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formAccentColor}
                      onChange={(e) => setFormAccentColor(e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer border-0 p-0"
                    />
                    <input
                      type="text"
                      value={formAccentColor}
                      onChange={(e) => setFormAccentColor(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mockup Device Preset</label>
                  <select
                    value={formMockupPreset}
                    onChange={(e) => setFormMockupPreset(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                  >
                    <option value="browser">Browser Window</option>
                    <option value="mobile">Mobile Screen</option>
                    <option value="tablet">Tablet Frame</option>
                    <option value="dashboard">Analytics Dashboard</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Project Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aura Luxury Resorts & Private Villas"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tagline / Subheading</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. High-converting boutique hospitality portal with direct booking"
                  value={formTagline}
                  onChange={(e) => setFormTagline(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Detailed Description</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Explain the technical scope and business solution..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tech Stack Tags (Comma-separated)</label>
                <input
                  type="text"
                  placeholder="Next.js, Tailwind CSS, Booking UI, Framer Motion"
                  value={formTagsText}
                  onChange={(e) => setFormTagsText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Key Deliverables (One per line)</label>
                <textarea
                  rows={3}
                  placeholder="Custom responsive guest portal&#10;Interactive room availability calendar&#10;Sub-second page speeds"
                  value={formDeliverablesText}
                  onChange={(e) => setFormDeliverablesText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Performance Stats (Label: Value per line)</label>
                <textarea
                  rows={3}
                  placeholder="Target Load Time: < 0.8s&#10;Lighthouse Score: 98/100&#10;Mobile Optimization: 100%"
                  value={formStatsText}
                  onChange={(e) => setFormStatsText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Visibility Status</label>
                  <select
                    value={formIsVisible}
                    onChange={(e) => setFormIsVisible(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  >
                    <option value={1}>Visible on Public Website</option>
                    <option value={0}>Hidden / Draft Only</option>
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
                  <span>{actionLoading ? 'Creating...' : 'Save New Project'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditModalOpen && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-brand-blue" />
                <h2 className="text-xl font-extrabold text-slate-900">
                  Edit Project Draft: {selectedProject.project_code}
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
                  onClick={fetchSessionAndProjects}
                  className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[11px] font-bold"
                >
                  Reload Page
                </button>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Accent Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formAccentColor}
                      onChange={(e) => setFormAccentColor(e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer border-0 p-0"
                    />
                    <input
                      type="text"
                      value={formAccentColor}
                      onChange={(e) => setFormAccentColor(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mockup Preset</label>
                  <select
                    value={formMockupPreset}
                    onChange={(e) => setFormMockupPreset(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  >
                    <option value="browser">Browser Window</option>
                    <option value="mobile">Mobile Screen</option>
                    <option value="tablet">Tablet Frame</option>
                    <option value="dashboard">Analytics Dashboard</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Draft Project Title</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Draft Tagline</label>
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

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tech Stack Tags (Comma-separated)</label>
                <input
                  type="text"
                  value={formTagsText}
                  onChange={(e) => setFormTagsText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Deliverables (One per line)</label>
                <textarea
                  rows={3}
                  value={formDeliverablesText}
                  onChange={(e) => setFormDeliverablesText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Performance Stats (Label: Value per line)</label>
                <textarea
                  rows={3}
                  value={formStatsText}
                  onChange={(e) => setFormStatsText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Visibility Status</label>
                  <select
                    value={formIsVisible}
                    onChange={(e) => setFormIsVisible(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  >
                    <option value={1}>Visible on Public Website</option>
                    <option value={0}>Hidden / Draft Only</option>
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
      {isDeleteModalOpen && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="font-extrabold text-slate-900 text-lg">Delete Portfolio Project</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete <strong className="text-slate-900">{selectedProject.published_title}</strong>? This action will permanently remove the record and cannot be undone.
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
                {actionLoading ? 'Deleting...' : 'Delete Project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
