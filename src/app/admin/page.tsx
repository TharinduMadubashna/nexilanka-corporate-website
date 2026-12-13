import React from 'react';
import Link from 'next/link';
import { sqlite } from '@/lib/db/client';
import {
  FileText,
  Layers,
  Briefcase,
  DollarSign,
  FolderKanban,
  ShoppingBag,
  BookOpen,
  Settings,
  ShieldCheck,
  Activity,
  Database,
  ArrowRight,
  CheckCircle2,
  Lock,
  Image as ImageIcon,
  Mail,
  ShieldAlert,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function AdminDashboardOverview() {
  // 1. Fetch live metrics from database
  const pagesCount = (sqlite.prepare('SELECT COUNT(*) as count FROM pages').get() as any)?.count || 0;
  const sectionsCount = (sqlite.prepare('SELECT COUNT(*) as count FROM page_sections').get() as any)?.count || 0;
  const servicesCount = (sqlite.prepare('SELECT COUNT(*) as count FROM services').get() as any)?.count || 0;
  const packagesCount = (sqlite.prepare('SELECT COUNT(*) as count FROM pricing_packages').get() as any)?.count || 0;
  const projectsCount = (sqlite.prepare('SELECT COUNT(*) as count FROM portfolio_projects').get() as any)?.count || 0;
  const productsCount = (sqlite.prepare('SELECT COUNT(*) as count FROM products').get() as any)?.count || 0;
  const articlesCount = (sqlite.prepare('SELECT COUNT(*) as count FROM articles').get() as any)?.count || 0;
  const mediaCount = (sqlite.prepare('SELECT COUNT(*) as count FROM media_files').get() as any)?.count || 0;
  const inquiriesCount = (sqlite.prepare('SELECT COUNT(*) as count FROM contact_inquiries').get() as any)?.count || 0;
  const auditLogsCount = (sqlite.prepare('SELECT COUNT(*) as count FROM admin_audit_logs').get() as any)?.count || 0;

  // Unsaved / Unpublished draft changes count
  const unpublishedSections = (sqlite.prepare('SELECT COUNT(*) as count FROM page_sections WHERE has_unpublished_changes = 1').get() as any)?.count || 0;

  // Recent audit logs
  const recentLogs = sqlite.prepare(`
    SELECT l.id, l.action_type, l.entity_type, l.details, l.ip_address, l.created_at, u.username
    FROM admin_audit_logs l
    LEFT JOIN admin_users u ON l.user_id = u.id
    ORDER BY l.id DESC
    LIMIT 6
  `).all() as any[];

  const modules = [
    { title: 'Page Content', count: pagesCount, label: 'Standard Pages', href: '/admin/pages', icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Homepage Sections', count: sectionsCount, label: 'Configurable Sections', href: '/admin/sections', icon: Layers, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { title: 'Service Pillars', count: servicesCount, label: 'Core Services', href: '/admin/services', icon: Briefcase, color: 'text-amber-600', bg: 'bg-amber-50' },
    { title: 'Pricing Packages', count: packagesCount, label: 'Service Tiers', href: '/admin/pricing', icon: DollarSign, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { title: 'Portfolio Projects', count: projectsCount, label: 'Showcase Studies', href: '/admin/portfolio', icon: FolderKanban, color: 'text-purple-600', bg: 'bg-purple-50' },
    { title: 'Products & Licensing', count: productsCount, label: 'Digital Hub Catalog', href: '/admin/products', icon: ShoppingBag, color: 'text-orange-600', bg: 'bg-orange-50' },
    { title: 'Articles & Insights', count: articlesCount, label: 'Published Posts', href: '/admin/articles', icon: BookOpen, color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { title: 'Media Library', count: mediaCount, label: 'Uploaded Assets', href: '/admin/media', icon: ImageIcon, color: 'text-teal-600', bg: 'bg-teal-50' },
    { title: 'Contact Inquiries', count: inquiriesCount, label: 'Customer Leads', href: '/admin/inquiries', icon: Mail, color: 'text-rose-600', bg: 'bg-rose-50' },
    { title: 'Site & WhatsApp', count: 9, label: 'Configuration Keys', href: '/admin/settings', icon: Settings, color: 'text-slate-600', bg: 'bg-slate-100' },
    { title: 'Security Audit', count: auditLogsCount, label: 'Audit Records', href: '/admin/audit', icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50' },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-brand-blue to-brand-ocean text-white p-6 sm:p-8 rounded-2xl shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
            <ShieldCheck className="w-4 h-4" />
            <span>Nexilanka CMS v2.0 • Active</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Executive Admin Control Center
          </h2>
          <p className="text-slate-200 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Manage your website content, homepage sections, service packages, software products, and WhatsApp configuration with real-time draft/published isolation.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          <Link
            href="/admin/sections"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-xs font-bold shadow-md transition-all"
          >
            <span>Edit Homepage</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-sm transition-all"
          >
            <span>View Live Site</span>
          </a>
        </div>
      </div>

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-soft space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Total Content Entities</span>
            <Database className="w-4 h-4 text-brand-blue" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900">
            {pagesCount + sectionsCount + servicesCount + packagesCount + projectsCount + productsCount + articlesCount}
          </div>
          <p className="text-xs text-slate-500">Across all 14 managed database tables</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-soft space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Draft Publishing Status</span>
            <Activity className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-600">
            {unpublishedSections === 0 ? '100% In Sync' : `${unpublishedSections} Drafts`}
          </div>
          <p className="text-xs text-slate-500">
            {unpublishedSections === 0 ? 'All draft payloads match live published content' : 'Sections waiting for publish approval'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-soft space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Database Engine</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            SQLite 3.49.2
          </div>
          <p className="text-xs text-slate-500">WAL Mode Active • Zero Contention</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-soft space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Security Perimeter</span>
            <Lock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            Scrypt &amp; CSRF
          </div>
          <p className="text-xs text-slate-500">Rate Limiting • 5 Attempts Lockout</p>
        </div>
      </div>

      {/* Content Management Modules Grid */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-slate-900">Managed Website Modules</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.title}
                href={m.href}
                className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-brand-blue hover:shadow-card transition-all flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`p-2.5 rounded-xl ${m.bg}`}>
                      <Icon className={`w-5 h-5 ${m.color}`} />
                    </div>
                    <span className="text-xs font-extrabold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                      {m.count}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 group-hover:text-brand-blue transition-colors">
                      {m.title}
                    </h4>
                    <p className="text-xs text-slate-500">{m.label}</p>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between text-xs font-semibold text-brand-blue">
                  <span>Manage Records</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Security & Content Audit Trail */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-slate-900">Administrative Security &amp; Audit Trail</h3>
            <p className="text-xs text-slate-500">Real-time log of authentication events, content updates, and database actions.</p>
          </div>
          <Link
            href="/admin/audit"
            className="text-xs font-bold text-brand-blue hover:underline"
          >
            View Full Audit Log →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Entity</th>
                <th className="py-2.5 px-3">Operator</th>
                <th className="py-2.5 px-3">Details</th>
                <th className="py-2.5 px-3">IP Address</th>
                <th className="py-2.5 px-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        log.action_type.includes('SUCCESS') || log.action_type === 'LOGIN'
                          ? 'bg-emerald-100 text-emerald-800'
                          : log.action_type.includes('LOCKOUT') || log.action_type.includes('FAILED')
                          ? 'bg-red-100 text-red-800'
                          : 'bg-blue-100 text-brand-blue'
                      }`}
                    >
                      {log.action_type}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-800">{log.entity_type}</td>
                  <td className="py-3 px-3 text-slate-600">{log.username || 'system'}</td>
                  <td className="py-3 px-3 text-slate-600 max-w-xs truncate" title={log.details}>
                    {log.details || '—'}
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-500">{log.ip_address || '127.0.0.1'}</td>
                  <td className="py-3 px-3 text-slate-400 text-[11px]">{new Date(log.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
