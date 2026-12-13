'use client';

import React, { useState, useEffect } from 'react';
import {
  Mail,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Archive,
  Trash2,
  Edit3,
  ExternalLink,
  RefreshCw,
  X,
  Phone,
  Building,
  DollarSign,
  User,
  MessageSquare,
  AlertTriangle,
  Save,
  Check,
} from 'lucide-react';
import { ContactInquiryItem } from '@/lib/cms/inquiries';
import { getClientCsrfToken } from '@/lib/auth/csrfClient';

export default function InquiriesAdminPage() {
  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>([]);
  const [metrics, setMetrics] = useState({
    total: 0,
    newCount: 0,
    inReviewCount: 0,
    respondedCount: 0,
    archivedCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [userRole, setUserRole] = useState<'super_admin' | 'editor'>('editor');

  // Modals
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState<ContactInquiryItem | null>(null);

  // Notes editing state
  const [editNotes, setEditNotes] = useState('');
  const [editStatus, setEditStatus] = useState<'new' | 'in_review' | 'responded' | 'archived'>('new');
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchSessionAndInquiries = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (serviceFilter !== 'all') params.set('service', serviceFilter);
      params.set('page', currentPage.toString());
      params.set('limit', '20');

      const [meRes, res] = await Promise.all([
        fetch('/api/admin/auth/me'),
        fetch(`/api/admin/inquiries?${params.toString()}`),
      ]);

      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData?.user?.role) setUserRole(meData.user.role);
      }

      if (res.ok) {
        const data = await res.json();
        setInquiries(data.items || data.inquiries || []);
        if (data.metrics) setMetrics(data.metrics);
        setTotalPages(data.pagination?.totalPages || data.totalPages || 1);
      } else {
        const errData = await res.json().catch(() => null);
        setFeedback({
          type: 'error',
          message: errData?.error || `Failed to fetch inquiries (HTTP ${res.status}).`,
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to connect to inquiries API.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndInquiries();
  }, [searchQuery, statusFilter, serviceFilter, currentPage]);

  const openDetailsModal = (inq: ContactInquiryItem) => {
    setSelectedInquiry(inq);
    setEditNotes(inq.internal_notes || '');
    setEditStatus(inq.status);
    setIsDetailsModalOpen(true);
  };

  const openDeleteModal = (inq: ContactInquiryItem) => {
    setSelectedInquiry(inq);
    setIsDeleteModalOpen(true);
  };

  const handleStatusUpdate = async (newStatus: 'new' | 'in_review' | 'responded' | 'archived') => {
    if (!selectedInquiry) return;
    setActionLoading(true);

    try {
      const csrfToken = await getClientCsrfToken();

      const res = await fetch(`/api/admin/inquiries/${selectedInquiry.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          status: newStatus,
          internalNotes: editNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update inquiry status.');
      }

      setFeedback({ type: 'success', message: `Inquiry status changed to '${newStatus}'.` });
      setSelectedInquiry(data);
      setEditStatus(newStatus);
      await fetchSessionAndInquiries();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedInquiry) return;
    setActionLoading(true);

    try {
      const csrfToken = await getClientCsrfToken();

      const res = await fetch(`/api/admin/inquiries/${selectedInquiry.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          status: editStatus,
          internalNotes: editNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save notes.');
      }

      setFeedback({ type: 'success', message: 'Internal administrative notes saved.' });
      setSelectedInquiry(data);
      await fetchSessionAndInquiries();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSubmit = async () => {
    if (!selectedInquiry) return;
    setActionLoading(true);

    try {
      const csrfToken = await getClientCsrfToken();

      const res = await fetch(`/api/admin/inquiries/${selectedInquiry.id}`, {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrfToken },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete inquiry.');
      }

      setFeedback({ type: 'success', message: `Inquiry from '${selectedInquiry.full_name}' deleted.` });
      setIsDeleteModalOpen(false);
      setIsDetailsModalOpen(false);
      await fetchSessionAndInquiries();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'new':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">NEW</span>;
      case 'in_review':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">IN REVIEW</span>;
      case 'responded':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">RESPONDED</span>;
      case 'archived':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">ARCHIVED</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-50 text-brand-blue">
              <Mail className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-brand-dark">Contact Inquiries Inbox</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-brand-blue border border-blue-200">
              {metrics.total} Inquiries
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Review incoming project briefs, client consultation requests, and customer inquiries from the public website.
          </p>
        </div>

        <button
          onClick={() => fetchSessionAndInquiries()}
          disabled={isLoading || actionLoading}
          className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors self-start sm:self-auto"
          title="Refresh inquiries"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Metric Cards Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div
          onClick={() => setStatusFilter('new')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'new'
              ? 'bg-amber-50/60 border-amber-300 ring-2 ring-amber-300'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>New / Unread</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-brand-dark mt-2">{metrics.newCount}</p>
        </div>

        <div
          onClick={() => setStatusFilter('in_review')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'in_review'
              ? 'bg-purple-50/60 border-purple-300 ring-2 ring-purple-300'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>In Review</span>
            <Edit3 className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-bold text-brand-dark mt-2">{metrics.inReviewCount}</p>
        </div>

        <div
          onClick={() => setStatusFilter('responded')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'responded'
              ? 'bg-emerald-50/60 border-emerald-300 ring-2 ring-emerald-300'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Responded</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-brand-dark mt-2">{metrics.respondedCount}</p>
        </div>

        <div
          onClick={() => setStatusFilter('archived')}
          className={`p-4 rounded-xl border cursor-pointer transition-all ${
            statusFilter === 'archived'
              ? 'bg-slate-100 border-slate-300 ring-2 ring-slate-400'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Archived</span>
            <Archive className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-brand-dark mt-2">{metrics.archivedCount}</p>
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

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-soft">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, company, content..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-1">
            {['all', 'new', 'in_review', 'responded', 'archived'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                  statusFilter === status
                    ? 'bg-brand-blue text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Inquiries List View */}
      {isLoading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
          <p className="text-sm text-slate-500">Loading customer inquiries...</p>
        </div>
      ) : feedback?.type === 'error' && inquiries.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-rose-200 p-8 space-y-3">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">Failed to Load Inquiries</h3>
          <p className="text-xs text-rose-600 max-w-sm mx-auto">{feedback.message}</p>
          <button
            onClick={() => fetchSessionAndInquiries()}
            className="mt-3 px-4 py-2 bg-brand-blue text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Connection</span>
          </button>
        </div>
      ) : inquiries.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-300 p-8 space-y-3">
          <Mail className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">No inquiries found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery || statusFilter !== 'all'
              ? 'No inquiries match your current search query or status filter.'
              : 'Your inbox is currently empty. Submissions from the public /contact page will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((inq) => (
            <div
              key={inq.id}
              onClick={() => openDetailsModal(inq)}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-soft hover:shadow-card hover:border-slate-300 transition-all cursor-pointer flex flex-col md:flex-row justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {getStatusBadge(inq.status)}
                  <span className="text-xs font-bold text-brand-dark">{inq.full_name}</span>
                  {inq.company && (
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Building className="w-3 h-3" />
                      <span>{inq.company}</span>
                    </span>
                  )}
                  <span className="text-xs text-slate-400">• {inq.email}</span>
                </div>

                <div className="space-y-1">
                  <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-brand-blue text-[11px] font-semibold">
                    {inq.service_interest}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {inq.message}
                  </p>
                </div>

                {inq.internal_notes && (
                  <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-200 text-[11px] text-amber-800 flex items-center gap-1.5">
                    <Edit3 className="w-3 h-3 text-amber-600 shrink-0" />
                    <span className="truncate">Note: {inq.internal_notes}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-row md:flex-col justify-between md:justify-center items-end border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-4 text-xs text-slate-400 shrink-0">
                <span>{new Date(inq.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                <span className="text-[11px] text-brand-blue font-semibold mt-1">View Details →</span>
              </div>
            </div>
          ))}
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

      {/* INQUIRY DETAILS MODAL */}
      {isDetailsModalOpen && selectedInquiry && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-brand-dark">{selectedInquiry.full_name}</h3>
                  {getStatusBadge(selectedInquiry.status)}
                </div>
                <p className="text-xs text-slate-400">
                  Received on {new Date(selectedInquiry.created_at).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Details Box */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs">
              <div className="space-y-1">
                <span className="text-slate-400 block">Email Address</span>
                <a href={`mailto:${selectedInquiry.email}`} className="font-semibold text-brand-blue hover:underline">
                  {selectedInquiry.email}
                </a>
              </div>
              <div className="space-y-1">
                <span className="text-slate-400 block">Phone / WhatsApp</span>
                <span className="font-semibold text-slate-800">
                  {selectedInquiry.phone || 'Not provided'}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-slate-400 block">Company</span>
                <span className="font-semibold text-slate-800">{selectedInquiry.company || 'Individual'}</span>
              </div>
              <div className="space-y-1">
                <span className="text-slate-400 block">Budget Tier</span>
                <span className="font-semibold text-slate-800">{selectedInquiry.budget_tier || 'Not specified'}</span>
              </div>
            </div>

            {/* Service & Message */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Service Pillar</label>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-brand-blue border border-blue-100">
                  {selectedInquiry.service_interest}
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Project Brief / Message</label>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {selectedInquiry.message}
                </div>
              </div>
            </div>

            {/* Status Transition Buttons */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-700">Update Status</label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('new')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    editStatus === 'new'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Mark as New
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('in_review')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    editStatus === 'in_review'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Mark In Review
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('responded')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    editStatus === 'responded'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Mark Responded
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('archived')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    editStatus === 'archived'
                      ? 'bg-slate-700 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Archive
                </button>
              </div>
            </div>

            {/* Internal Administrative Notes */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-700">Internal Admin Notes</label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Add confidential notes for sales/consulting team..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Notes</span>
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              {userRole === 'super_admin' ? (
                <button
                  type="button"
                  onClick={() => openDeleteModal(selectedInquiry)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Inquiry</span>
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => setIsDetailsModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-brand-blue text-white text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {isDeleteModalOpen && selectedInquiry && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600">
              <span className="p-2 rounded-xl bg-rose-100">
                <Trash2 className="w-5 h-5" />
              </span>
              <h3 className="text-lg font-bold text-brand-dark">Delete Inquiry?</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete inquiry from <strong className="text-slate-800">&quot;{selectedInquiry.full_name}&quot;</strong>? This action will permanently remove it from the database.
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
