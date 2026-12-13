'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings,
  Globe,
  Phone,
  MessageSquare,
  Building2,
  ExternalLink,
  Save,
  Send,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface SettingItem {
  id: number;
  settingKey: string;
  publishedValue: string;
  draftValue: string;
  groupName: string;
  hasUnpublishedChanges: number;
  lastPublishedAt: string;
  draftUpdatedAt: string;
}

export default function SiteSettingsAdminPage() {
  const [settings, setSettings] = useState<SettingItem[]>([]);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [csrfToken, setCsrfToken] = useState('');
  const [activeTab, setActiveTab] = useState<'general' | 'contact' | 'whatsapp' | 'subsidiary'>('general');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);

  // Load session CSRF token and settings
  const fetchSettings = async () => {
    try {
      setLoading(true);
      // Get CSRF token
      const meRes = await fetch('/api/admin/auth/me');
      if (meRes.ok) {
        const meData = await meRes.json();
        setCsrfToken(meData.csrfToken || '');
      }

      const res = await fetch('/api/admin/settings');
      if (!res.ok) {
        throw new Error('Failed to load site settings from server.');
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.settings)) {
        setSettings(data.settings);
        const initialMap: Record<string, string> = {};
        for (const item of data.settings) {
          initialMap[item.settingKey] = item.draftValue;
        }
        setFormValues(initialMap);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Error loading settings' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const hasUnpublished = settings.some((s) => s.hasUnpublishedChanges === 1);
  const isFormDirty = settings.some((s) => formValues[s.settingKey] !== s.draftValue);

  const handleInputChange = (key: string, value: string) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveDraft = async () => {
    try {
      setSaving(true);
      setFeedback(null);

      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ settings: formValues }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update draft settings.');
      }

      setSettings(data.settings);
      setFeedback({ type: 'success', message: 'Draft configuration saved successfully.' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    try {
      setPublishing(true);
      setFeedback(null);

      // First save any local form modifications
      if (isFormDirty) {
        const patchRes = await fetch('/api/admin/settings', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': csrfToken,
          },
          body: JSON.stringify({ settings: formValues }),
        });
        if (!patchRes.ok) {
          const patchData = await patchRes.json();
          throw new Error(patchData.error || 'Failed to save pending changes before publishing.');
        }
      }

      const res = await fetch('/api/admin/settings/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Publish operation failed.');
      }

      setSettings(data.settings);
      setShowPublishModal(false);
      setFeedback({
        type: 'success',
        message: `Published successfully! Revision #${data.revisionVersion} recorded in historical audit trail.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Publish failed' });
    } finally {
      setPublishing(false);
    }
  };

  const handleDiscard = async () => {
    try {
      setDiscarding(true);
      setFeedback(null);

      const res = await fetch('/api/admin/settings/discard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Discard operation failed.');
      }

      setSettings(data.settings);
      const restoredMap: Record<string, string> = {};
      for (const item of data.settings) {
        restoredMap[item.settingKey] = item.draftValue;
      }
      setFormValues(restoredMap);
      setShowDiscardModal(false);
      setFeedback({ type: 'success', message: 'All pending draft modifications have been discarded.' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Discard failed' });
    } finally {
      setDiscarding(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <div className="w-8 h-8 border-4 border-brand-blue border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-slate-500 font-medium">Loading site settings...</p>
      </div>
    );
  }

  const isWhatsAppDisabled = formValues['whatsapp_widget_active'] !== '1';

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-16">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">
            <Settings className="w-3.5 h-3.5 text-brand-blue" />
            <span>Global Configuration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Site Settings &amp; WhatsApp CMS
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage company brand identity, contact lines, subsidiary links, and customer communication channels.
          </p>
        </div>

        {/* Global Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {hasUnpublished && (
            <button
              onClick={() => setShowDiscardModal(true)}
              disabled={discarding || publishing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Discard Draft</span>
            </button>
          )}

          <button
            onClick={handleSaveDraft}
            disabled={saving || publishing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm transition-colors"
          >
            <Save className="w-3.5 h-3.5 text-brand-blue" />
            <span>{saving ? 'Saving...' : 'Save Draft'}</span>
          </button>

          <button
            onClick={() => setShowPublishModal(true)}
            disabled={publishing || (!hasUnpublished && !isFormDirty)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-md transition-all ${
              hasUnpublished || isFormDirty
                ? 'bg-brand-orange hover:bg-brand-orangeHover'
                : 'bg-slate-300 cursor-not-allowed'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{publishing ? 'Publishing...' : 'Publish to Live'}</span>
          </button>
        </div>
      </div>

      {/* Unsaved Changes Banner */}
      {(hasUnpublished || isFormDirty) && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-3 text-amber-800 text-xs">
          <div className="flex items-center gap-2.5 font-medium">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isFormDirty
                ? 'You have unsaved form edits. Click "Save Draft" or "Publish to Live".'
                : 'Unpublished changes pending in draft state. Public site will not reflect edits until published.'}
            </span>
          </div>
          <span className="font-bold text-[10px] uppercase bg-amber-200/60 px-2.5 py-1 rounded-md text-amber-900 shrink-0">
            Draft Active
          </span>
        </div>
      )}

      {/* Feedback Alerts */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center justify-between border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="font-bold hover:underline ml-3">
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar gap-2 sm:gap-6">
        <button
          onClick={() => setActiveTab('general')}
          className={`pb-3.5 px-2 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'general'
              ? 'border-brand-blue text-brand-blue'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>General Brand</span>
        </button>

        <button
          onClick={() => setActiveTab('contact')}
          className={`pb-3.5 px-2 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'contact'
              ? 'border-brand-blue text-brand-blue'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Phone className="w-4 h-4" />
          <span>Contact &amp; Studio</span>
        </button>

        <button
          onClick={() => setActiveTab('whatsapp')}
          className={`pb-3.5 px-2 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'whatsapp'
              ? 'border-brand-blue text-brand-blue'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>WhatsApp Integration</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              isWhatsAppDisabled ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {isWhatsAppDisabled ? 'Disabled' : 'Active'}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('subsidiary')}
          className={`pb-3.5 px-2 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'subsidiary'
              ? 'border-brand-blue text-brand-blue'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Subsidiaries &amp; Links</span>
        </button>
      </div>

      {/* Tab 1: General Brand Configuration */}
      {activeTab === 'general' && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-slate-900">Brand Identity &amp; Corporate Positioning</h3>
            <p className="text-xs text-slate-500">Core company name and corporate tagline used across portal metadata and headers.</p>
          </div>

          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Official Company Name</label>
              <input
                type="text"
                value={formValues['site_name'] || ''}
                onChange={(e) => handleInputChange('site_name', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:border-brand-blue focus:ring-1 focus:ring-brand-blue"
                placeholder="e.g. Nexilanka International (Pvt) Ltd"
              />
              <p className="text-[11px] text-slate-400">Used in title tags, copyright notices, and official email templates.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Corporate Tagline</label>
              <input
                type="text"
                value={formValues['site_tagline'] || ''}
                onChange={(e) => handleInputChange('site_tagline', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:border-brand-blue focus:ring-1 focus:ring-brand-blue"
                placeholder="e.g. Engineering Modern Digital Excellence"
              />
              <p className="text-[11px] text-slate-400">Displayed in hero badges and search engine snippet descriptions.</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Contact & Headquarters */}
      {activeTab === 'contact' && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-slate-900">Contact Channels &amp; Office Locations</h3>
            <p className="text-xs text-slate-500">
              Primary communication channels displayed in footer, consultation modals, and inquiry forms.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Primary Official Email</label>
              <input
                type="email"
                value={formValues['primary_email'] || ''}
                onChange={(e) => handleInputChange('primary_email', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:border-brand-blue focus:ring-1 focus:ring-brand-blue"
                placeholder="e.g. info@nexilanka.lk"
              />
              <p className="text-[11px] text-slate-400">Official inbound email for general inquiries.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Corporate Hotline Phone</label>
              <input
                type="text"
                value={formValues['hotline_phone'] || ''}
                onChange={(e) => handleInputChange('hotline_phone', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:border-brand-blue focus:ring-1 focus:ring-brand-blue"
                placeholder="e.g. +94 11 234 5678"
              />
              <p className="text-[11px] text-slate-400">Displayed on official contact pages once verified.</p>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Headquarters Address</label>
              <textarea
                rows={2}
                value={formValues['headquarters_address'] || ''}
                onChange={(e) => handleInputChange('headquarters_address', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:border-brand-blue focus:ring-1 focus:ring-brand-blue"
                placeholder="e.g. Level 14, World Trade Center, Colombo 01, Sri Lanka"
              />
              <p className="text-[11px] text-slate-400">Physical address for corporate verification and footer display.</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: WhatsApp Integration */}
      {activeTab === 'whatsapp' && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-slate-900">WhatsApp Customer Interaction Widget</h3>
            <p className="text-xs text-slate-500">
              Configure floating button and direct client messaging to the Nexilanka business line.
            </p>
          </div>

          {/* Mandatory Executive Warning Banner */}
          <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 flex items-start gap-3 text-slate-700 text-xs">
            <ShieldCheck className="w-5 h-5 text-brand-blue shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-slate-900">Governance Directive — WhatsApp Activation Policy:</p>
              <p className="text-slate-600 leading-relaxed">
                The floating WhatsApp widget is kept strictly <strong>DISABLED</strong> by default. It will not render on
                the live website until the Managing Director explicitly assigns the official verified corporate WhatsApp
                number. Attempting to activate with demo placeholder numbers is automatically blocked by the API guard.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Activation Switch */}
            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
              <div>
                <span className="text-sm font-bold text-slate-900 block">Enable WhatsApp Floating Widget</span>
                <span className="text-xs text-slate-500">
                  When enabled, shows floating WhatsApp action badge at bottom-right of public pages.
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleInputChange(
                    'whatsapp_widget_active',
                    formValues['whatsapp_widget_active'] === '1' ? '0' : '1'
                  )
                }
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  formValues['whatsapp_widget_active'] === '1' ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    formValues['whatsapp_widget_active'] === '1' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">WhatsApp Corporate Number</label>
                <input
                  type="text"
                  value={formValues['whatsapp_number'] || ''}
                  onChange={(e) => handleInputChange('whatsapp_number', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:border-brand-blue focus:ring-1 focus:ring-brand-blue"
                  placeholder="+947XXXXXXXX (International format, no dashes)"
                />
                <p className="text-[11px] text-slate-400">Must include country code without symbols (e.g. +94770000000).</p>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Default Pre-filled Message</label>
                <textarea
                  rows={2}
                  value={formValues['whatsapp_default_message'] || ''}
                  onChange={(e) => handleInputChange('whatsapp_default_message', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:border-brand-blue focus:ring-1 focus:ring-brand-blue"
                  placeholder="e.g. Hello Nexilanka team, I would like to inquire about your digital services."
                />
                <p className="text-[11px] text-slate-400">Pre-populates the chat field when the user clicks the WhatsApp button.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Subsidiaries & SEO Links */}
      {activeTab === 'subsidiary' && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-slate-900">Subsidiary Platforms &amp; Ecosystem Links</h3>
            <p className="text-xs text-slate-500">Destination URLs for specialized subsidiary platforms and external portals.</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Digital Hub Official Store URL</label>
              <div className="relative">
                <input
                  type="url"
                  value={formValues['digitalhub_url'] || ''}
                  onChange={(e) => handleInputChange('digitalhub_url', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:border-brand-blue focus:ring-1 focus:ring-brand-blue pr-10"
                  placeholder="https://digitalhub.lk"
                />
                <ExternalLink className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
              </div>
              <p className="text-[11px] text-slate-400">Bound dynamically to products section and footer store navigation links.</p>
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation Modal */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-brand-dark">
              <div className="p-2.5 bg-orange-100 text-brand-orange rounded-xl">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">Confirm Site Settings Publication</h3>
                <p className="text-xs text-slate-500">Synchronize all draft configurations to live production.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              This action will atomically overwrite the current published site settings, generate a versioned revision
              snapshot in the database, and log an audit record.
            </p>

            <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1 border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-500">WhatsApp Widget Status:</span>
                <span className="font-bold text-slate-800">
                  {formValues['whatsapp_widget_active'] === '1' ? 'ACTIVE' : 'DISABLED'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Corporate Name:</span>
                <span className="font-bold text-slate-800 truncate max-w-[200px]">{formValues['site_name']}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowPublishModal(false)}
                disabled={publishing}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handlePublish}
                disabled={publishing}
                className="px-5 py-2 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-xs font-bold shadow-md"
              >
                {publishing ? 'Publishing...' : 'Confirm & Publish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discard Confirmation Modal */}
      {showDiscardModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-700">
              <div className="p-2.5 bg-rose-100 text-rose-600 rounded-xl">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">Discard Uncommitted Draft Changes?</h3>
                <p className="text-xs text-slate-500">Revert draft settings back to the current published state.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to discard all pending draft modifications? Any changes saved to draft since the last
              publication will be lost.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowDiscardModal(false)}
                disabled={discarding}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDiscard}
                disabled={discarding}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md"
              >
                {discarding ? 'Discarding...' : 'Yes, Discard Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
