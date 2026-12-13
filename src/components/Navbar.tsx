"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, ChevronDown, Sparkles } from "lucide-react";

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const pathname = usePathname();

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "About Us", href: "/about" },
    { label: "Services & Packages", href: "/services" },
    { label: "Portfolio", href: "/portfolio" },
    { label: "Products & Ecosystem", href: "/products" },
    { label: "Insights", href: "/insights" },
    { label: "Careers", href: "/careers" },
  ];

  const serviceCategories = [
    { label: "Web Development", href: "/services#web-development", desc: "Business sites, e-commerce & web apps (From LKR 25,000)" },
    { label: "Digital Marketing", href: "/services#digital-marketing", desc: "Social media, Meta/Google ads & SEO (From LKR 35,000/mo)" },
    { label: "Graphic Design & Branding", href: "/services#graphic-design", desc: "Logos, brand identity & social creatives (From LKR 20,000)" },
    { label: "Business Email Solutions", href: "/services#business-email", desc: "Custom domain email & migration (From LKR 4,500/yr)" },
    { label: "IT & Cloud Solutions", href: "/services#it-cloud", desc: "Hosting, domain DNS & cloud advisory (From LKR 30,000)" },
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <>
      {/* Top Demo Notice Banner */}
      <div className="bg-brand-dark text-slate-300 text-xs py-1.5 px-4 text-center border-b border-slate-700 flex items-center justify-center gap-2">
        <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
        <span>
          <strong>Nexilanka International Corporate &amp; Portfolio Staging:</strong> Unverified company details and portfolio projects are marked as DEMO / CONCEPT.
        </span>
      </div>

      {/* Main Navigation Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-brand-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative h-12 w-auto flex items-center">
                <img
                  src="/assets/nexilanka-logo.png"
                  alt="Nexilanka International (Pvt) Ltd"
                  className="h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                />
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden xl:flex items-center gap-7">
              {navLinks.map((link) => {
                if (link.href === "/services") {
                  return (
                    <div
                      key={link.href}
                      className="relative"
                      onMouseEnter={() => setServicesDropdownOpen(true)}
                      onMouseLeave={() => setServicesDropdownOpen(false)}
                    >
                      <Link
                        href={link.href}
                        className={`inline-flex items-center gap-1 text-sm font-medium transition-colors duration-150 py-2 ${
                          isActive(link.href)
                            ? "text-brand-blue font-bold border-b-2 border-brand-orange"
                            : "text-slate-600 hover:text-brand-blue"
                        }`}
                      >
                        <span>{link.label}</span>
                        <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                      </Link>

                      {/* Dropdown Menu */}
                      {servicesDropdownOpen && (
                        <div className="absolute top-full left-0 w-80 bg-white rounded-xl shadow-xl border border-slate-100 p-3 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150 z-50">
                          <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
                            5 Core Technology Pillars
                          </div>
                          {serviceCategories.map((cat, idx) => (
                            <Link
                              key={idx}
                              href={cat.href}
                              onClick={() => setServicesDropdownOpen(false)}
                              className="block p-2.5 rounded-lg hover:bg-slate-50 transition-colors group"
                            >
                              <p className="text-xs font-bold text-brand-dark group-hover:text-brand-blue">
                                {cat.label}
                              </p>
                              <p className="text-[11px] text-slate-500 line-clamp-1">
                                {cat.desc}
                              </p>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`text-sm font-medium transition-colors duration-150 ${
                      isActive(link.href)
                        ? "text-brand-blue font-bold border-b-2 border-brand-orange pb-1"
                        : "text-slate-600 hover:text-brand-blue"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {/* Header Right CTA */}
            <div className="hidden xl:flex items-center gap-4">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-orange hover:bg-brand-orangeHover text-white text-sm font-semibold shadow-sm transition-all duration-150 hover:shadow-md"
              >
                <span>Get a Quote</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Mobile / Tablet Menu Button */}
            <div className="xl:hidden flex items-center">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-md text-slate-700 hover:text-brand-blue hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-blue"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-white border-b border-brand-border px-4 pt-3 pb-6 space-y-3 shadow-lg animate-in slide-in-from-top-2 duration-200 max-h-[85vh] overflow-y-auto">
            <div className="space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2.5 rounded-md text-base font-medium ${
                    isActive(link.href)
                      ? "bg-slate-100 text-brand-blue font-bold"
                      : "text-slate-700 hover:bg-slate-50 hover:text-brand-blue"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Mobile Service Categories List */}
            <div className="pt-2 border-t border-slate-100 space-y-1">
              <p className="px-3 text-xs font-bold text-slate-400 uppercase tracking-wider">
                Services &amp; Packages (Demo)
              </p>
              {serviceCategories.map((cat, idx) => (
                <Link
                  key={idx}
                  href={cat.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-600 hover:text-brand-blue"
                >
                  &bull; {cat.label}
                </Link>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100">
              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-brand-orange text-white font-semibold text-center shadow-sm"
              >
                <span>Request Project Proposal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
};
