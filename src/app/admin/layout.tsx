'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Layers,
  Briefcase,
  DollarSign,
  FolderKanban,
  ShoppingBag,
  BookOpen,
  Image as ImageIcon,
  Mail,
  Settings,
  ShieldAlert,
  LogOut,
  RefreshCw,
  Menu,
  X,
  AlertTriangle,
  Clock,
  User,
  Users,
  CheckCircle2,
} from 'lucide-react';

interface AdminUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'editor';
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  // If on login page, render children directly without the dashboard shell
  const isLoginPage = pathname === '/admin/login';

  const [user, setUser] = useState<AdminUser | null>(null);
  const [csrfToken, setCsrfToken] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isPurgingCache, setIsPurgingCache] = useState(false);
  const [purgeSuccess, setPurgeSuccess] = useState<string | null>(null);
  const [purgeError, setPurgeError] = useState<string | null>(null);
  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [sessionMinutesRemaining, setSessionMinutesRemaining] = useState<number>(480);
  const [showSessionWarning, setShowSessionWarning] = useState(false);

  useEffect(() => {
    if (isLoginPage) return;

    // Fetch active session info
    fetch('/api/admin/auth/me')
      .then((res) => {
        if (!res.ok) {
          router.push('/admin/login');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data && data.authenticated) {
          setUser(data.user);
          setCsrfToken(data.csrfToken);
        }
      })
      .catch(() => {
        router.push('/admin/login');
      });

    // Session expiry countdown interval (8 hour standard session)
    const timer = setInterval(() => {
      setSessionMinutesRemaining((prev) => {
        const next = Math.max(0, prev - 1);
        if (next <= 5 && next > 0) {
          setShowSessionWarning(true);
        }
        if (next === 0) {
          router.push('/admin/login?expired=1');
        }
        return next;
      });
    }, 60000);

    return () => clearInterval(timer);
  }, [isLoginPage, router]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST' });
    } finally {
      router.push('/admin/login');
      router.refresh();
    }
  };

  const handlePurgeCache = async () => {
    setIsPurgingCache(true);
    setPurgeSuccess(null);
    setPurgeError(null);

    try {
      const res = await fetch('/api/admin/cache/revalidate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        setPurgeError(data.error || 'Cache purge failed.');
      } else {
        setPurgeSuccess('Global ISR static cache successfully revalidated across all routes.');
        setTimeout(() => setPurgeSuccess(null), 5000);
      }
    } catch (err: any) {
      setPurgeError(err.message || 'Network error triggering cache purge.');
    } finally {
      setIsPurgingCache(false);
      setShowPurgeModal(false);
    }
  };

  const navLinks = [
    { href: '/admin', label: 'Dashboard Overview', icon: LayoutDashboard },
    { href: '/admin/pages', label: 'Page Content Manager', icon: FileText },
    { href: '/admin/sections', label: 'Homepage Section Editor', icon: Layers },
    { href: '/admin/services', label: 'Services Manager', icon: Briefcase },
    { href: '/admin/pricing', label: 'Pricing & Packages', icon: DollarSign },
    { href: '/admin/portfolio', label: 'Portfolio Projects', icon: FolderKanban },
    { href: '/admin/products', label: 'Products & Ecosystem', icon: ShoppingBag },
    { href: '/admin/articles', label: 'Insights & Blog Articles', icon: BookOpen },
    { href: '/admin/media', label: 'Media Library', icon: ImageIcon },
    { href: '/admin/inquiries', label: 'Contact Inquiries', icon: Mail },
    { href: '/admin/settings', label: 'Site & WhatsApp Settings', icon: Settings },
    { href: '/admin/users', label: 'Admin Users & Access', icon: Users },
    { href: '/admin/audit', label: 'Security Audit Logs', icon: ShieldAlert },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row text-slate-800 overflow-x-hidden">
      {/* Mobile Header Bar */}
      <div className="lg:hidden bg-brand-dark text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="bg-white p-1.5 rounded-lg">
            <Image
              src="/assets/nexilanka-logo.png"
              alt="Nexilanka Logo"
              width={100}
              height={28}
              className="h-6 w-auto object-contain"
            />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-400">CMS Admin</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 focus:outline-none"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-brand-dark text-slate-300 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:inset-auto flex flex-col justify-between ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Logo & Portal Branding */}
          <div className="p-6 border-b border-slate-800 flex items-center gap-3">
            <div className="bg-white p-2 rounded-xl shadow-sm">
              <Image
                src="/assets/nexilanka-logo.png"
                alt="Nexilanka International"
                width={120}
                height={32}
                className="h-7 w-auto object-contain"
              />
            </div>
            <div>
              <div className="text-xs font-bold text-white tracking-wide">Nexilanka CMS</div>
              <div className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">Enterprise Admin</div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1 overflow-y-auto max-h-[calc(100vh-220px)]">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-brand-blue text-white shadow-md font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Identity & Logout in Sidebar Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center justify-between mb-3 px-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-brand-blue text-white font-bold flex items-center justify-center text-xs shrink-0">
                {user?.username ? user.username.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-bold text-white truncate">{user?.fullName || 'Administrator'}</div>
                <div className="text-[10px] text-slate-400 truncate">@{user?.username || 'admin'}</div>
              </div>
            </div>
            <span
              className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                user?.role === 'super_admin'
                  ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                  : 'bg-blue-400/20 text-blue-300 border border-blue-400/30'
              }`}
            >
              {user?.role === 'super_admin' ? 'SUPER ADMIN' : 'EDITOR'}
            </span>
          </div>

          <button
            onClick={() => setShowLogoutModal(true)}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold text-red-400 hover:text-white hover:bg-red-950/60 transition-colors border border-red-900/40"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between shadow-sm sticky top-0 z-30 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 mr-2">
            <h1 className="text-sm sm:text-base md:text-lg font-bold text-slate-900 truncate">
              Nexilanka Executive Management Console
            </h1>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-semibold border border-amber-200 shrink-0">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>Dev Environment</span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Cache Purge Action (super_admin only) */}
            {user?.role === 'super_admin' && (
              <button
                onClick={() => setShowPurgeModal(true)}
                disabled={isPurgingCache}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-300 hover:border-brand-blue bg-white text-xs font-semibold text-slate-700 hover:text-brand-blue shadow-sm transition-all cursor-pointer"
                title="Purge Next.js static cache across all public website pages"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isPurgingCache ? 'animate-spin text-brand-blue' : ''}`} />
                <span className="hidden md:inline">Purge Cache</span>
              </button>
            )}

            {/* Session Expiry Indicator */}
            <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Session: <strong>{Math.floor(sessionMinutesRemaining / 60)}h {sessionMinutesRemaining % 60}m</strong></span>
            </div>

            <button
              onClick={() => setShowLogoutModal(true)}
              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Global Notifications */}
        {purgeSuccess && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-6 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{purgeSuccess}</span>
          </div>
        )}
        {purgeError && (
          <div className="bg-red-50 border-b border-red-200 px-6 py-2.5 text-xs font-semibold text-red-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <span>{purgeError}</span>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          {children}
        </main>
      </div>

      {/* Purge Cache Confirmation Modal */}
      {showPurgeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 text-brand-blue">
              <div className="p-2.5 rounded-xl bg-blue-50">
                <RefreshCw className="w-6 h-6 text-brand-blue" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Purge Static Cache?</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This action will trigger an on-demand ISR revalidation across all public website pages (`/`, `/about`, `/services`, `/portfolio`, `/products`, `/insights`, `/careers`, `/contact`), flushing cached static pages and serving updated database content immediately.
            </p>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowPurgeModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handlePurgeCache}
                disabled={isPurgingCache}
                className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-brand-blue hover:bg-brand-ocean shadow-md transition-all flex items-center gap-2"
              >
                {isPurgingCache ? 'Purging...' : 'Confirm Purge'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-2 rounded-xl bg-red-50">
                <LogOut className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Sign Out of Admin Portal?</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you wish to end your active administrative session? Unsaved draft changes will remain stored in the database.
            </p>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Stay Signed In
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-700 shadow-md transition-all"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Expiry Warning Modal (pops up at < 5 minutes) */}
      {showSessionWarning && (
        <div className="fixed bottom-6 right-6 z-50 bg-amber-500 text-white rounded-2xl p-5 shadow-2xl max-w-sm border-2 border-white flex items-start gap-3.5">
          <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider">Session Expiring Soon</h4>
            <p className="text-xs leading-relaxed text-amber-50">
              Your administrative session will expire in <strong>{sessionMinutesRemaining} minutes</strong>. Please save your draft changes or re-authenticate to maintain continuous access.
            </p>
            <button
              onClick={() => setShowSessionWarning(false)}
              className="text-[11px] font-bold underline hover:text-white"
            >
              Dismiss Notice
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
