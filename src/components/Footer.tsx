"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, Phone, MapPin, ArrowUpRight, Sparkles } from "lucide-react";
import { DemoBadge } from "./DemoBadge";

interface PublicSiteSettings {
  site_name?: string;
  headquarters_address?: string;
  primary_email?: string;
  hotline_phone?: string;
  digitalhub_url?: string;
}

export const Footer: React.FC = () => {
  const pathname = usePathname();
  const [settings, setSettings] = useState<PublicSiteSettings | null>(null);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;

    fetch("/api/public/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.success && data.settings) {
          setSettings(data.settings);
        }
      })
      .catch(() => {});
  }, [pathname]);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  // Placeholder check helper: ensures mock contact details are never published
  const isPlaceholder = (val?: string) => {
    if (!val) return true;
    const lower = val.toLowerCase().trim();
    return (
      lower.includes("demo") ||
      lower.includes("placeholder") ||
      lower.includes("sample") ||
      lower.includes("+94 76 194 5979") ||
      lower.includes("contact@nexilanka.com") ||
      lower === "+94 11 234 5678" ||
      lower === "info@nexilanka.lk"
    );
  };

  const address = settings?.headquarters_address || "Level 14, World Trade Center, Colombo 01, Sri Lanka";
  const digitalHubUrl = settings?.digitalhub_url || "https://digitalhub.lk";
  const hasOfficialEmail = settings?.primary_email && !isPlaceholder(settings.primary_email);
  const hasOfficialPhone = settings?.hotline_phone && !isPlaceholder(settings.hotline_phone);

  return (
    <footer className="bg-brand-dark text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-2.5 rounded-lg inline-block">
              <img
                src="/assets/nexilanka-logo.png"
                alt="Nexilanka International Logo"
                className="h-9 w-auto object-contain"
              />
            </div>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              Nexilanka International (Pvt) Ltd is a forward-thinking digital agency and technology solutions company delivering web engineering, digital marketing, graphic design &amp; branding, business email setups, and IT cloud infrastructure.
            </p>
            <div className="pt-2 space-y-2">
              <div className="inline-flex items-center gap-2 text-xs text-slate-400 bg-slate-800/80 px-3 py-1.5 rounded-md border border-slate-700">
                <span className="text-amber-400 font-mono">REG: [DEMO PV-00294821]</span>
                <DemoBadge label="SAMPLE REG #" />
              </div>
              <p className="text-[11px] text-slate-500 leading-normal">
                Notice: All package rates, campaign stats, and portfolio showcases featured on this site are illustrative concept demos.
              </p>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white text-sm font-semibold tracking-wider uppercase mb-4">
              Navigation
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-amber-400 transition-colors">Home</Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-amber-400 transition-colors">About Us</Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-amber-400 transition-colors">Services &amp; Pricing</Link>
            </li>
            <li>
              <Link href="/pricing" className="hover:text-amber-400 transition-colors">Pricing</Link>
              </li>
              <li>
                <Link href="/portfolio" className="hover:text-amber-400 transition-colors flex items-center gap-1.5">
                  <span>Portfolio Showcase</span>
                  <span className="px-1.5 py-0.2 rounded bg-brand-orange text-white text-[9px] font-bold">New</span>
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-amber-400 transition-colors">Products &amp; Ecosystem</Link>
              </li>
              <li>
                <Link href="/insights" className="hover:text-amber-400 transition-colors">Insights &amp; Articles</Link>
              </li>
              <li>
                <Link href="/careers" className="hover:text-amber-400 transition-colors">Careers</Link>
              </li>
            </ul>
          </div>

          {/* 5 Core Digital Solutions */}
          <div>
            <h4 className="text-white text-sm font-semibold tracking-wider uppercase mb-4">
              5 Core Services
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/services#web-development" className="hover:text-amber-400 transition-colors">
                  Web Development (LKR 25k+)
                </Link>
              </li>
              <li>
                <Link href="/services#digital-marketing" className="hover:text-amber-400 transition-colors">
                  Digital Marketing &amp; SEO
                </Link>
              </li>
              <li>
                <Link href="/services#graphic-design" className="hover:text-amber-400 transition-colors">
                  Graphic Design &amp; Branding
                </Link>
              </li>
              <li>
                <Link href="/services#business-email" className="hover:text-amber-400 transition-colors">
                  Business Email Solutions
                </Link>
              </li>
              <li>
                <Link href="/services#it-cloud" className="hover:text-amber-400 transition-colors">
                  IT &amp; Cloud Solutions
                </Link>
              </li>
              <li className="pt-2 border-t border-slate-800">
                <a
                  href={digitalHubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-medium"
                >
                  <span>Digital Hub Store</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Details & Consultation CTA (Sanitized - No Mock Contacts) */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <h4 className="text-white text-sm font-semibold tracking-wider uppercase">
                Contact &amp; Studio
              </h4>
            </div>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <span>{address}</span>
              </li>

              {/* Render official phone only if verified and non-placeholder */}
              {hasOfficialPhone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-brand-orange shrink-0" />
                  <span>{settings?.hotline_phone}</span>
                </li>
              )}

              {/* Render official email only if verified and non-placeholder */}
              {hasOfficialEmail && (
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-brand-orange shrink-0" />
                  <span>{settings?.primary_email}</span>
                </li>
              )}

              <li className="flex items-center gap-2 text-xs text-slate-400 pt-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span>
                <span>Direct client inquiries via enterprise consultation</span>
              </li>

              <li className="pt-2">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-xs font-bold shadow-md transition-colors w-full justify-center"
                >
                  <span>Schedule Consultation</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Nexilanka International (Pvt) Ltd. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-slate-400">Privacy Notice</Link>
            <Link href="/terms" className="hover:text-slate-400">Terms of Service</Link>
            <span className="text-slate-600">|</span>
            <span className="text-amber-400/80">Corporate Digital Portfolio Staging</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
