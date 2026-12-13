"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Code2,
  TrendingUp,
  Palette,
  Mail,
  Cloud,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Shield,
  Layers,
  Sparkles,
  ChevronRight,
  Send,
  Eye,
  Star,
  Check,
  Compass,
} from "lucide-react";
import { DemoBadge } from "@/components/DemoBadge";
import { ProjectMockup } from "@/components/ProjectMockup";
import { SERVICE_CATEGORIES, PORTFOLIO_PROJECTS, ServiceCategory } from "@/data/servicesData";
import { PublicSectionContent, PublicService, PublicPortfolioProject } from "@/lib/cms/public";
import { validateAndParseStatsCounter, StatMetricItem } from "@/lib/cms/statsValidator";
import { VisualBackgroundLayer } from "@/components/cms/VisualBackgroundLayer";
import { SectionVisualWrapper } from "@/components/cms/SectionVisualWrapper";

export function HomeClientView({
  initialSections = [],
  initialServices = [],
  initialProjects = [],
  isPreview = false,
}: {
  initialSections?: PublicSectionContent[];
  initialServices?: PublicService[];
  initialProjects?: PublicPortfolioProject[];
  isPreview?: boolean;
}) {
  const servicesList = initialServices.length > 0 ? initialServices : SERVICE_CATEGORIES;
  const projectsList = initialProjects && initialProjects.length > 0 ? initialProjects : PORTFOLIO_PROJECTS;
  const [activeServiceTab, setActiveServiceTab] = useState<string>("web-development");
  const [selectedInquiryService, setSelectedInquiryService] = useState<string>("Web Development");
  const [formSubmitted, setFormSubmitted] = useState<boolean>(false);

  const selectedCategoryData = servicesList.find((s) => s.id === activeServiceTab) || servicesList[0] || SERVICE_CATEGORIES[0];
  const featuredProjects = projectsList.slice(0, 4);


  // Section lookups
  const heroSection = initialSections.find((s) => s.sectionKey === "hero");
  const servicesSection = initialSections.find((s) => s.sectionKey === "services_overview");
  const productsSection = initialSections.find((s) => s.sectionKey === "featured_products");
  const portfolioSection = initialSections.find((s) => s.sectionKey === "portfolio_preview");
  const whySection = initialSections.find((s) => s.sectionKey === "why_choose_us");
  const statsSection = initialSections.find((s) => s.sectionKey === "stats_counter");
  const ctaSection = initialSections.find((s) => s.sectionKey === "cta_banner");
  const statMetrics = validateAndParseStatsCounter(statsSection?.contentBody);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitted(true);
    setTimeout(() => {
      // Keep feedback visible for user confidence
    }, 100);
  };

  const getServiceIcon = (iconName: string) => {
    switch (iconName) {
      case "Code2":
        return <Code2 className="w-7 h-7 text-brand-orange" />;
      case "TrendingUp":
        return <TrendingUp className="w-7 h-7 text-brand-blue" />;
      case "Palette":
        return <Palette className="w-7 h-7 text-brand-orange" />;
      case "Mail":
        return <Mail className="w-7 h-7 text-brand-blue" />;
      case "Cloud":
        return <Cloud className="w-7 h-7 text-brand-orange" />;
      default:
        return <Code2 className="w-7 h-7 text-brand-blue" />;
    }
  };

  return (
    <div className="space-y-28 pb-24">
      {/* 1. UPGRADED HERO SECTION */}
      {heroSection?.isVisible !== false && (
        <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-brand-bg pt-16 pb-28 border-b border-slate-200">
          <VisualBackgroundLayer customStyles={heroSection?.customStyles} />
          {/* Subtle geometric grid background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#004B7A0a_1px,transparent_1px),linear-gradient(to_bottom,#004B7A0a_1px,transparent_1px)] bg-[size:32px_32px]"></div>

          {/* Ambient Gradient Glows */}
          <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[650px] h-[320px] bg-gradient-to-tr from-brand-blue/15 to-brand-orange/15 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SectionVisualWrapper customStyles={heroSection?.customStyles}>
              <div className="text-center space-y-8">
                {/* Corporate Header Tag */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-slate-200 shadow-sm text-brand-blue text-xs font-semibold tracking-wide uppercase">
              <Sparkles className="w-4 h-4 text-brand-orange" />
              <span>
                {heroSection?.badgeText || "Nexilanka International (Pvt) Ltd • Corporate Digital Agency"}
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-brand-dark tracking-tight max-w-5xl mx-auto leading-[1.12]">
              {heroSection?.heading || "Enterprise Technology & Modern Digital Solutions"}
            </h1>

            {/* Subtitle */}
            <p className="text-lg sm:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
              {heroSection?.subheading ||
                "From high-converting web engineering and data-driven marketing campaigns to memorable brand identity and enterprise cloud infrastructure, we build digital solutions that elevate your enterprise."}
            </p>

            {/* Dual Action CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Link
                href={heroSection?.primaryCtaUrl || "/services"}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-base shadow-soft hover:shadow-hover transition-all"
              >
                <span>{heroSection?.primaryCtaLabel || "Explore Services & Packages"}</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href={heroSection?.secondaryCtaUrl || "/portfolio"}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white border-2 border-brand-blue text-brand-blue hover:bg-blue-50/70 font-bold text-base shadow-sm transition-all"
              >
                <Eye className="w-5 h-5 text-brand-blue" />
                <span>{heroSection?.secondaryCtaLabel || "View Concept Portfolio"}</span>
              </Link>
            </div>

            {/* Quick Metrics & Capabilities Ribbon (Dynamic CMS Binding DEF-04) */}
            {statsSection?.isVisible !== false && (
              <div className="pt-8 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
                {statMetrics.map((stat) => (
                  <div
                    key={stat.id}
                    className="p-4 bg-white/90 backdrop-blur-sm rounded-xl border border-slate-200 shadow-sm text-left hover:border-brand-blue transition-colors"
                  >
                    <p className="text-xs text-slate-500 font-medium">{stat.label}</p>
                    <p
                      className={`text-base font-bold ${
                        stat.colorTheme === "orange"
                          ? "text-brand-orange"
                          : stat.colorTheme === "ocean"
                          ? "text-brand-ocean"
                          : stat.colorTheme === "blue"
                          ? "text-brand-blue"
                          : "text-brand-dark"
                      }`}
                    >
                      {stat.value}
                    </p>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{stat.subtext}</p>
                  </div>
                ))}
              </div>
            )}
              </div>
            </SectionVisualWrapper>
          </div>
        </section>
      )}

      {/* 2. FIVE CORE SERVICES GRID */}
      {servicesSection?.isVisible !== false && (
        <section className="relative overflow-hidden max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <VisualBackgroundLayer customStyles={servicesSection?.customStyles} />
          <div className="relative z-10 space-y-12">
            <SectionVisualWrapper customStyles={servicesSection?.customStyles}>
            <div className="text-center space-y-3 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100 text-brand-orange text-xs font-bold uppercase tracking-wider">
              <span>{servicesSection?.badgeText || "Specialized Capabilities"}</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold text-brand-dark">
              {servicesSection?.heading || "Specialized Enterprise Technology Services"}
            </h2>
            <p className="text-slate-600 text-base sm:text-lg">
              {servicesSection?.subheading ||
                "We provide full-lifecycle technical and creative solutions designed to scale your brand across all digital touchpoints."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {servicesList.map((svc) => (
              <div
                key={svc.id}
                className="bg-white rounded-2xl border border-brand-border p-8 shadow-soft hover:shadow-card hover:border-brand-blue transition-all duration-300 flex flex-col justify-between group"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="p-3.5 bg-slate-50 rounded-xl inline-block border border-slate-100 group-hover:bg-blue-50 transition-colors">
                      {getServiceIcon(svc.iconName)}
                    </div>
                    <span className="text-xs font-bold text-brand-orange bg-orange-50 px-2.5 py-1 rounded-full border border-orange-100">
                      {svc.packages[0]?.price}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-brand-dark group-hover:text-brand-blue transition-colors">
                      {svc.shortTitle}
                    </h3>
                    <p className="text-xs font-semibold text-brand-ocean mt-1">
                      {svc.tagline}
                    </p>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {svc.description}
                  </p>

                  {/* Sub-services list */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Core Offerings
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {svc.subServices.slice(0, 4).map((sub, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                          <span>{sub}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between">
                  <Link
                    href={`/services#${svc.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-blue hover:text-brand-orange transition-colors"
                  >
                    <span>View Packages</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <DemoBadge label="DEMO PRICING" />
                </div>
              </div>
            ))}

            {/* 6th Card: Subsidiary Digital Hub */}
            <div className="bg-gradient-to-br from-brand-dark to-slate-900 rounded-2xl p-8 text-white shadow-soft flex flex-col justify-between">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="p-3.5 bg-white/10 rounded-xl inline-block border border-white/10">
                    <Layers className="w-7 h-7 text-amber-400" />
                  </div>
                  <span className="text-xs font-bold text-amber-300 bg-amber-500/20 px-2.5 py-1 rounded-full border border-amber-500/30">
                    {productsSection?.badgeText || "Subsidiary Store"}
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {productsSection?.heading || "Digital Hub Commerce"}
                  </h3>
                  <p className="text-xs text-amber-400 font-mono mt-1">digitalhub.lk</p>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {productsSection?.subheading ||
                    "Nexilanka International's specialized digital licensing platform facilitating authentic productivity software and digital tools."}
                </p>
                <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs text-slate-300">
                  <p className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-amber-400" /> Genuine Software Subscriptions</p>
                  <p className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-amber-400" /> Instant Digital Delivery</p>
                  <p className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-amber-400" /> Local Sri Lankan Support</p>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-white/10">
                <a
                  href="https://digitalhub.lk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm shadow-md transition-all"
                >
                  <span>Visit Digital Hub Store</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
            </SectionVisualWrapper>
          </div>
        </section>
      )}

      {/* 3. INTERACTIVE PRICING CALCULATOR / TIER SWITCHER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="bg-slate-900 rounded-3xl p-8 sm:p-14 text-white shadow-2xl relative overflow-hidden">
          {/* Background decorative glow */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-orange/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 space-y-10">
            <div className="text-center space-y-3 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Transparent Illustrative Packages</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
                Interactive Service Package Explorer
              </h2>
              <p className="text-sm text-slate-300">
                Select a service pillar below to review illustrative starter, business, and professional demo package options.
              </p>
              <div className="pt-1">
                <DemoBadge label="ILLUSTRATIVE DEMO PRICING" />
              </div>
            </div>

            {/* Service Filter Tabs */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              {servicesList.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveServiceTab(cat.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 ${
                    activeServiceTab === cat.id
                      ? "bg-brand-orange text-white shadow-lg shadow-orange-500/30 scale-105"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                  }`}
                >
                  {cat.shortTitle}
                </button>
              ))}
            </div>

            {/* 3 Package Cards for Active Service */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
              {selectedCategoryData.packages.map((pkg, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl p-7 flex flex-col justify-between transition-all duration-300 relative ${
                    pkg.popular
                      ? "bg-gradient-to-b from-slate-800 to-slate-850 border-2 border-brand-orange shadow-2xl scale-[1.02]"
                      : "bg-slate-800/60 border border-slate-700/80 hover:border-slate-500"
                  }`}
                >
                  {pkg.popular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-brand-orange text-white text-[11px] font-black uppercase tracking-wider shadow-md">
                      {pkg.badge || "Popular Choice"}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                        {pkg.badge && !pkg.popular ? pkg.badge : selectedCategoryData.shortTitle}
                      </span>
                      <h3 className="text-xl font-bold text-white mt-1">{pkg.name}</h3>
                    </div>

                    <div className="py-2 border-y border-slate-700/60">
                      <p className="text-3xl font-black text-white">{pkg.price}</p>
                      {pkg.cadence && (
                        <p className="text-[11px] text-slate-400 mt-1">{pkg.cadence}</p>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {pkg.desc}
                    </p>

                    <div className="space-y-2 pt-2">
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Included Features
                      </p>
                      <ul className="space-y-2 text-xs text-slate-300">
                        {pkg.features.map((feat, fIdx) => (
                          <li key={fIdx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-6 mt-6 border-t border-slate-700">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedInquiryService(`${selectedCategoryData.shortTitle} - ${pkg.name}`);
                        const el = document.getElementById("consultation-form");
                        el?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className={`w-full py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 ${
                        pkg.popular
                          ? "bg-brand-orange hover:bg-brand-orangeHover text-white shadow-md"
                          : "bg-white/10 hover:bg-white/20 text-white"
                      }`}
                    >
                      <span>Choose {pkg.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. FEATURED CONCEPT DEMO PORTFOLIO SHOWCASE */}
      {portfolioSection?.isVisible !== false && (
        <section className="relative overflow-hidden max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <VisualBackgroundLayer customStyles={portfolioSection?.customStyles} />
          <div className="relative z-10 space-y-12">
            <SectionVisualWrapper customStyles={portfolioSection?.customStyles}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-brand-blue text-xs font-bold uppercase tracking-wider">
                <Compass className="w-3.5 h-3.5 text-brand-orange" />
                <span>{portfolioSection?.badgeText || "Project Demonstrations"}</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-brand-dark">
                {portfolioSection?.heading || "Featured Concept Demonstrations"}
              </h2>
              <p className="text-slate-600 text-base">
                {portfolioSection?.subheading ||
                  "Explore realistic concept architecture, interactive web mockups, and digital marketing strategies engineered to enterprise standards."}
              </p>
            </div>
            <div>
              <Link
                href="/portfolio"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white font-bold text-sm shadow-sm transition-all"
              >
                <span>Explore All 6 Projects</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* 2x2 Concept Projects Grid with Realistic Device Mockups */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {featuredProjects.map((project) => (
              <div
                key={project.id}
                className="bg-white rounded-2xl border border-brand-border overflow-hidden shadow-soft hover:shadow-card transition-all duration-300 flex flex-col justify-between"
              >
                <div className="p-7 space-y-6">
                  {/* Project Header Info */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-brand-blue uppercase tracking-wider">
                      {project.category}
                    </span>
                    <DemoBadge label="CONCEPT DEMO" />
                  </div>

                  <div>
                    <h3 className="text-2xl font-bold text-brand-dark">{project.title}</h3>
                    <p className="text-sm font-semibold text-brand-ocean mt-1">
                      {project.tagline}
                    </p>
                  </div>

                  {/* Realistic Device Visual Mockup Component */}
                  <ProjectMockup projectId={project.id} />

                  {/* Project Description */}
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {project.description}
                  </p>

                  {/* Key Deliverables Bulletpoints */}
                  <div className="space-y-2 pt-2">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Architecture &amp; Highlights
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                      {project.deliverables.slice(0, 2).map((del, dIdx) => (
                        <li key={dIdx} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-brand-orange shrink-0 mt-0.5" />
                          <span>{del}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Metric Badges */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                    {project.stats.map((st, sIdx) => (
                      <div key={sIdx} className="p-2 bg-slate-50 rounded-lg">
                        <p className="text-[10px] text-slate-500">{st.label}</p>
                        <p className="text-xs font-bold text-brand-dark font-mono">{st.value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-7 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex flex-wrap gap-1.5">
                    {project.tags.map((t, tIdx) => (
                      <span
                        key={tIdx}
                        className="px-2 py-0.5 rounded bg-white text-[10px] font-medium text-slate-600 border border-slate-200"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <Link
                    href="/portfolio"
                    className="text-xs font-bold text-brand-orange hover:text-brand-orangeHover inline-flex items-center gap-1"
                  >
                    <span>View Case Study</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
            </SectionVisualWrapper>
          </div>
        </section>
      )}

      {/* 5. CORPORATE DISCOVERY & LIFECYCLE METHODOLOGY */}
      {whySection?.isVisible !== false && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden bg-brand-dark text-white rounded-3xl p-8 sm:p-14 space-y-10 shadow-xl">
            <VisualBackgroundLayer customStyles={whySection?.customStyles} />
            <div className="relative z-10 space-y-10">
              <SectionVisualWrapper customStyles={whySection?.customStyles}>
              <div className="text-center space-y-3 max-w-2xl mx-auto">
              <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                {whySection?.badgeText || "Engineering Disciplines"}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
                {whySection?.heading || "The Nexilanka Digital Delivery Lifecycle"}
              </h2>
              <p className="text-sm text-slate-300">
                {whySection?.subheading ||
                  "A structured 4-phase framework ensuring predictability, quality, and rigorous multi-viewport testing."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
              <div className="p-6 bg-white/5 rounded-2xl border border-white/10 space-y-3">
                <span className="text-xs font-black text-amber-400">PHASE 01</span>
                <h4 className="font-bold text-white text-lg">Discovery &amp; Strategy</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Comprehensive stakeholder mapping, requirements gathering, competitor analysis, and KPI definition.
                </p>
              </div>
              <div className="p-6 bg-white/5 rounded-2xl border border-white/10 space-y-3">
                <span className="text-xs font-black text-amber-400">PHASE 02</span>
                <h4 className="font-bold text-white text-lg">UI/UX &amp; Branding</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Wireframing, typography, color tokens, and responsive user journey architecture designed for high conversion.
                </p>
              </div>
              <div className="p-6 bg-white/5 rounded-2xl border border-white/10 space-y-3">
                <span className="text-xs font-black text-amber-400">PHASE 03</span>
                <h4 className="font-bold text-white text-lg">Agile Engineering</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Modular Next.js &amp; TypeScript development, API gateways, database normalization, and automated regression testing.
                </p>
              </div>
              <div className="p-6 bg-white/5 rounded-2xl border border-white/10 space-y-3">
                <span className="text-xs font-black text-amber-400">PHASE 04</span>
                <h4 className="font-bold text-white text-lg">Cloud Optimization</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Edge caching, DNS hardening (SPF/DKIM), SSL automation, and comprehensive post-launch warranty support.
                </p>
              </div>
            </div>
            </SectionVisualWrapper>
          </div>
          </div>
        </section>
      )}

      {/* 6. STATS & METRICS COUNTER SECTION (Order 6) */}
      {statsSection?.isVisible !== false && (
        <section className="relative overflow-hidden max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <VisualBackgroundLayer customStyles={statsSection?.customStyles} />
          <div className="relative z-10 space-y-8">
            <SectionVisualWrapper customStyles={statsSection?.customStyles}>
            <div className="text-center space-y-3 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-brand-blue text-xs font-bold uppercase tracking-wider">
              <span>{statsSection?.badgeText || "MEASURED IMPACT"}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-brand-dark">
              {statsSection?.heading || "Numbers That Reflect Our Commitment"}
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              {statsSection?.subheading || "Key operational metrics and platform reliability figures."}
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-5xl mx-auto">
            <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm text-center space-y-2 hover:border-brand-blue transition-colors">
              <p className="text-3xl sm:text-4xl font-black text-brand-blue">5+</p>
              <p className="text-sm font-bold text-brand-dark">Core Digital Pillars</p>
              <p className="text-xs text-slate-500">Web, Marketing, Branding, Mail & Cloud</p>
            </div>
            <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm text-center space-y-2 hover:border-brand-orange transition-colors">
              <p className="text-3xl sm:text-4xl font-black text-brand-orange">100%</p>
              <p className="text-sm font-bold text-brand-dark">Genuine Software</p>
              <p className="text-xs text-slate-500">Authorized Digital Hub Commerce</p>
            </div>
            <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm text-center space-y-2 hover:border-brand-blue transition-colors">
              <p className="text-3xl sm:text-4xl font-black text-brand-blue">99.9%</p>
              <p className="text-sm font-bold text-brand-dark">Uptime SLA</p>
              <p className="text-xs text-slate-500">Enterprise Cloud Infrastructure</p>
            </div>
            <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-sm text-center space-y-2 hover:border-brand-dark transition-colors">
              <p className="text-3xl sm:text-4xl font-black text-brand-dark">24/7</p>
              <p className="text-sm font-bold text-brand-dark">Dedicated Support</p>
              <p className="text-xs text-slate-500">SLA-Backed Corporate Monitoring</p>
            </div>
          </div>
            </SectionVisualWrapper>
          </div>
        </section>
      )}

      {/* 7. INTERACTIVE CONSULTATION & INQUIRY FORM */}
      {ctaSection?.isVisible !== false && (
        <section id="consultation-form" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden bg-white p-8 sm:p-12 rounded-3xl border border-brand-border shadow-card space-y-8">
            <VisualBackgroundLayer customStyles={ctaSection?.customStyles} />
            <div className="relative z-10 space-y-8">
              <SectionVisualWrapper customStyles={ctaSection?.customStyles}>
              <div className="space-y-3 text-center max-w-xl mx-auto">
              <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                {ctaSection?.badgeText || "Project Initiation"}
              </span>
              <h2 className="text-3xl font-extrabold text-brand-dark">
                {ctaSection?.heading || "Request a Formal Project Consultation"}
              </h2>
              <p className="text-sm text-slate-600">
                {ctaSection?.subheading ||
                  "Select your required digital service, package tier, and outline your objectives. Our team will prepare a structured proposal."}
              </p>
            </div>

            {formSubmitted ? (
              <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-4 animate-in fade-in duration-300">
                <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-emerald-900">
                  Inquiry Received (Demo Simulation)
                </h3>
                <p className="text-sm text-emerald-700 max-w-md mx-auto">
                  Thank you for your interest in <strong>{selectedInquiryService}</strong>. In production staging, your inquiry is logged for client coordination.
                </p>
                <button
                  type="button"
                  onClick={() => setFormSubmitted(false)}
                  className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors"
                >
                  Submit Another Inquiry
                </button>
              </div>
            ) : (
              <form className="space-y-5" onSubmit={handleFormSubmit}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Priyantha Jayasuriya"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Official Work Email *
                    </label>
                    <input
                      type="email"
                      placeholder="name@organization.com"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Company / Organization *
                    </label>
                    <input
                      type="text"
                      placeholder="Company or Brand Name"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Target Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      placeholder="+94 7X XXX XXXX"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Service Pillar of Interest
                    </label>
                    <select
                      value={selectedInquiryService}
                      onChange={(e) => setSelectedInquiryService(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm bg-white"
                    >
                      <option value="Web Development">Web Development (Starter / Business / Pro)</option>
                      <option value="Digital Marketing">Digital Marketing &amp; Meta/Google Ads</option>
                      <option value="Graphic Design">Graphic Design &amp; Brand Identity</option>
                      <option value="Business Email">Business Domain Email Solutions</option>
                      <option value="IT & Cloud Solutions">IT &amp; Cloud Infrastructure Solutions</option>
                      <option value="Digital Hub Store">Digital Hub Software Subscriptions</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Target Investment Range (Illustrative)
                    </label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm bg-white">
                      <option>Under LKR 30,000 (Starter)</option>
                      <option>LKR 30,000 - LKR 60,000 (Business Tier)</option>
                      <option>LKR 60,000 - LKR 100,000 (Professional Tier)</option>
                      <option>LKR 100,000+ (Enterprise Custom Scope)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Project Requirements &amp; Scope Overview *
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Outline your project timeline, desired pages or deliverables, and any specific requirements..."
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm"
                    required
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit Consultation Request (Demo Staging)</span>
                </button>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                  <span>Direct consultation &bull; No automated spam</span>
                  <DemoBadge label="SIMULATION FORM" />
                </div>
              </form>
            )}
            </SectionVisualWrapper>
          </div>
          </div>
        </section>
      )}
    </div>
  );
}
