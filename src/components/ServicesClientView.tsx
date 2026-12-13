"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Code2,
  TrendingUp,
  Palette,
  Mail,
  Cloud,
  CheckCircle2,
  ArrowRight,
  Shield,
  Layers,
  Sparkles,
  ChevronDown,
  Check,
  ExternalLink,
  HelpCircle,
} from "lucide-react";
import { DemoBadge } from "@/components/DemoBadge";
import { SERVICE_CATEGORIES, ServiceCategory } from "@/data/servicesData";
import { PublicSectionContent, PublicService } from "@/lib/cms/public";
import { VisualBackgroundLayer } from "@/components/cms/VisualBackgroundLayer";
import { SectionVisualWrapper } from "@/components/cms/SectionVisualWrapper";

export function ServicesClientView({
  initialSections = [],
  initialServices = [],
  isPreview = false,
}: {
  initialSections?: PublicSectionContent[];
  initialServices?: PublicService[];
  isPreview?: boolean;
}) {
  const servicesList = initialServices.length > 0 ? initialServices : SERVICE_CATEGORIES;
  const [activeTab, setActiveTab] = useState<string>("web-development");

  const servicesHero = initialSections.find((s) => s.sectionKey === "services_hero");
  const servicesProcess = initialSections.find((s) => s.sectionKey === "services_process");

  const getServiceIcon = (iconName: string) => {
    switch (iconName) {
      case "Code2":
        return <Code2 className="w-8 h-8 text-brand-orange" />;
      case "TrendingUp":
        return <TrendingUp className="w-8 h-8 text-brand-blue" />;
      case "Palette":
        return <Palette className="w-8 h-8 text-brand-orange" />;
      case "Mail":
        return <Mail className="w-8 h-8 text-brand-blue" />;
      case "Cloud":
        return <Cloud className="w-8 h-8 text-brand-orange" />;
      default:
        return <Code2 className="w-8 h-8 text-brand-blue" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-24">
      {/* 1. Header Hero (services_hero) */}
      {servicesHero?.isVisible !== false && (
        <div className="relative overflow-hidden text-center space-y-4 max-w-3xl mx-auto">
          <VisualBackgroundLayer customStyles={servicesHero?.customStyles} />
          <SectionVisualWrapper customStyles={servicesHero?.customStyles}>
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100 text-brand-blue text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-brand-orange" />
                <span>{servicesHero?.badgeText || "Enterprise Services & Packages"}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-brand-dark tracking-tight">
                {servicesHero?.heading || "Comprehensive Technology & Digital Solutions"}
              </h1>
              <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
                {servicesHero?.subheading ||
                  "Explore our five core service disciplines, each paired with transparent illustrative demo packages engineered to deliver measurable business performance."}
              </p>
              <div className="pt-1 flex items-center justify-center gap-3">
                <DemoBadge label="ILLUSTRATIVE DEMO PACKAGES" />
              </div>
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* 2. Quick Navigation Anchor Bar */}
      <div className="sticky top-20 z-40 bg-white/95 backdrop-blur-md p-2.5 rounded-2xl border border-slate-200 shadow-md flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar">
        {servicesList.map((cat) => (
          <a
            key={cat.id}
            href={`#${cat.id}`}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap bg-slate-100 text-slate-700 hover:bg-brand-blue hover:text-white transition-colors"
          >
            {cat.shortTitle}
          </a>
        ))}
      </div>

      {/* 3. Deep Dive into the 5 Service Categories */}
      <div className="space-y-20">
        {servicesList.map((svc, idx) => (
          <section
            key={svc.id}
            id={svc.id}
            className="scroll-mt-36 bg-white rounded-3xl border border-brand-border p-8 sm:p-12 shadow-card space-y-10"
          >
            {/* Category Header */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-slate-100 pb-8">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-slate-50 rounded-2xl inline-block border border-slate-100">
                    {getServiceIcon(svc.iconName)}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                      Service Pillar 0{idx + 1}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark">
                      {svc.title}
                    </h2>
                  </div>
                </div>

                <p className="text-sm font-bold text-brand-ocean">
                  {svc.tagline}
                </p>

                <p className="text-slate-600 text-sm leading-relaxed">
                  {svc.description}
                </p>

                {/* Sub-services Pills */}
                <div className="pt-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Scope of Offerings
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {svc.subServices.map((sub, sIdx) => (
                      <span
                        key={sIdx}
                        className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium border border-slate-200"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Technical Features & Standards */}
              <div className="lg:col-span-5 bg-gradient-to-br from-slate-50 to-blue-50/50 p-6 sm:p-7 rounded-2xl border border-blue-100/80 space-y-3">
                <h3 className="text-xs font-bold text-brand-blue uppercase tracking-wider">
                  Quality Standards &amp; Deliverables
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-700">
                  {svc.features.map((feat, fIdx) => (
                    <li key={fIdx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Pricing Packages Row */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold text-brand-dark">
                    {svc.shortTitle} — Illustrative Demo Packages
                  </h3>
                  <p className="text-xs text-slate-500">
                    Transparent benchmark pricing models illustrating scope tiers.
                  </p>
                </div>
                <DemoBadge label="DEMO PRICING" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                {svc.packages.map((pkg, pIdx) => (
                  <div
                    key={pIdx}
                    className={`rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 ${
                      pkg.popular
                        ? "bg-slate-900 text-white shadow-xl ring-2 ring-brand-orange relative"
                        : "bg-slate-50 text-slate-800 border border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {pkg.popular && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-brand-orange text-white text-[10px] font-black uppercase tracking-wider">
                        {pkg.badge || "Recommended"}
                      </span>
                    )}

                    <div className="space-y-4">
                      <div>
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${pkg.popular ? "text-amber-400" : "text-brand-ocean"}`}>
                          {pkg.badge && !pkg.popular ? pkg.badge : "Package Tier"}
                        </span>
                        <h4 className={`text-lg font-bold mt-0.5 ${pkg.popular ? "text-white" : "text-brand-dark"}`}>
                          {pkg.name}
                        </h4>
                      </div>

                      <div className={`py-2 border-y ${pkg.popular ? "border-slate-800" : "border-slate-200"}`}>
                        <p className={`text-2xl font-black ${pkg.popular ? "text-white" : "text-brand-dark"}`}>
                          {pkg.price}
                        </p>
                        {pkg.cadence && (
                          <p className={`text-[11px] mt-0.5 ${pkg.popular ? "text-slate-400" : "text-slate-500"}`}>
                            {pkg.cadence}
                          </p>
                        )}
                      </div>

                      <p className={`text-xs leading-relaxed ${pkg.popular ? "text-slate-300" : "text-slate-600"}`}>
                        {pkg.desc}
                      </p>

                      <div className="space-y-2 pt-2">
                        <p className={`text-[11px] font-bold uppercase tracking-wider ${pkg.popular ? "text-slate-400" : "text-slate-500"}`}>
                          Deliverables Included
                        </p>
                        <ul className="space-y-2 text-xs">
                          {pkg.features.map((feat, fIdx) => (
                            <li key={fIdx} className="flex items-start gap-2">
                              <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${pkg.popular ? "text-amber-400" : "text-brand-orange"}`} />
                              <span className={pkg.popular ? "text-slate-200" : "text-slate-700"}>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-6 mt-6 border-t border-slate-200/40">
                      <Link
                        href="/contact"
                        className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                          pkg.popular
                            ? "bg-brand-orange hover:bg-brand-orangeHover text-white shadow-md"
                            : "bg-white hover:bg-slate-100 text-brand-dark border border-slate-300"
                        }`}
                      >
                        <span>Request {pkg.name}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      {/* 4. Subsidiary Spotlight (Digital Hub) */}
      <section className="bg-gradient-to-br from-brand-dark via-slate-900 to-black text-white rounded-3xl p-8 sm:p-12 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold">
            <Layers className="w-3.5 h-3.5" />
            <span>Digital Commerce Flagship</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Digital Hub — Genuine Digital Licenses &amp; Subscriptions
          </h2>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            As a central arm of our technology services, Digital Hub (<code className="text-amber-400">digitalhub.lk</code>) supplies authentic, guaranteed software licenses, operating systems, and creative tools for professionals and corporations across Sri Lanka.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="https://digitalhub.lk"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm shadow-md transition-all"
            >
              <span>Explore Software Store</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition-colors"
            >
              <span>View Product Ecosystem</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Process & Methodology Banner (services_process) */}
      {servicesProcess?.isVisible !== false && (
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-50 to-orange-50 border border-brand-border rounded-3xl p-8 sm:p-12 text-center space-y-5">
          <VisualBackgroundLayer customStyles={servicesProcess?.customStyles} />
          <SectionVisualWrapper customStyles={servicesProcess?.customStyles}>
            <div className="relative z-10 space-y-5">
              {servicesProcess?.badgeText && (
                <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                  {servicesProcess.badgeText}
                </span>
              )}
              <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark">
                {servicesProcess?.heading || "Need a Custom Multi-Service Solution?"}
              </h2>
              <p className="text-slate-600 text-sm max-w-xl mx-auto leading-relaxed">
                {servicesProcess?.contentBody ||
                  servicesProcess?.subheading ||
                  "We frequently architect bundled packages combining web engineering, brand identity, and managed cloud mail for seamless corporate launches."}
              </p>
              <div>
                <Link
                  href={servicesProcess?.primaryCtaUrl || "/contact"}
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm shadow-soft transition-all"
                >
                  <span>{servicesProcess?.primaryCtaLabel || "Consult Our Solutions Team"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </SectionVisualWrapper>
        </div>
      )}
    </div>
  );
}
