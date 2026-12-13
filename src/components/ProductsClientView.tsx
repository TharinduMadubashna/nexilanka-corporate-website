"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, Layers, ShieldCheck, Sparkles, Check, ArrowRight } from "lucide-react";
import { DemoBadge } from "@/components/DemoBadge";
import { PublicSectionContent, PublicProduct } from "@/lib/cms/public";
import { VisualBackgroundLayer } from "@/components/cms/VisualBackgroundLayer";
import { SectionVisualWrapper } from "@/components/cms/SectionVisualWrapper";

export function ProductsClientView({
  initialSections = [],
  initialProducts = [],
  isPreview = false,
}: {
  initialSections?: PublicSectionContent[];
  initialProducts?: PublicProduct[];
  isPreview?: boolean;
}) {
  const productsHero = initialSections.find((s) => s.sectionKey === "products_hero");
  const productsFlagship = initialSections.find((s) => s.sectionKey === "products_flagship");

  const flagshipProduct = initialProducts?.find((p) => p.isSubsidiaryFlagship);
  const catalogProducts = initialProducts && initialProducts.length > 0
    ? initialProducts.filter((p) => !p.isSubsidiaryFlagship)
    : null;

  const defaultCategories = [
    {
      title: "Operating Systems & Productivity",
      desc: "Genuine operating system licenses and office productivity software suites.",
      examples: "Windows 11 Pro, Windows 10 Pro, Microsoft Office Lifetime Suites",
    },
    {
      title: "Design & Creative Media",
      desc: "Professional subscriptions for graphic design, UI/UX, and video production.",
      examples: "Adobe Creative Cloud All Apps, Canva Pro, CapCut Pro Subscriptions",
    },
    {
      title: "Engineering & Architecture",
      desc: "CAD and 3D modeling tools for engineering, drafting, and construction workflows.",
      examples: "AutoCAD, Revit, Civil 3D, and technical modeling suites",
    },
    {
      title: "AI & E-Learning Platforms",
      desc: "Advanced AI tools and premier online educational platforms for professional upskilling.",
      examples: "Google Gemini Advanced, ChatGPT Plus, Coursera Plus Accounts",
    },
  ];


  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Header (products_hero) */}
      {productsHero?.isVisible !== false && (
        <div className="relative overflow-hidden text-center space-y-4 max-w-3xl mx-auto">
          <VisualBackgroundLayer customStyles={productsHero?.customStyles} />
          <SectionVisualWrapper customStyles={productsHero?.customStyles}>
            <div className="relative z-10 space-y-4">
              <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                {productsHero?.badgeText || "Products & Ecosystem"}
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark">
                {productsHero?.heading || "Digital Platforms & Software Solutions"}
              </h1>
              <p className="text-slate-600 text-base leading-relaxed">
                {productsHero?.subheading ||
                  "Discover the consumer and commercial digital platforms operated by Nexilanka International (Pvt) Ltd."}
              </p>
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* Flagship Product: Digital Hub (products_flagship) */}
      {productsFlagship?.isVisible !== false && (
        <div className="relative overflow-hidden bg-white rounded-2xl border-2 border-brand-blue p-8 sm:p-12 shadow-card space-y-8">
          <VisualBackgroundLayer customStyles={productsFlagship?.customStyles} />
          <SectionVisualWrapper customStyles={productsFlagship?.customStyles}>
            <div className="relative z-10 space-y-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-brand-blue text-xs font-bold uppercase tracking-wider">
                    <span>{productsFlagship?.badgeText || "Flagship Platform"}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-brand-dark">
                    {productsFlagship?.heading || "Digital Hub (digitalhub.lk)"}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {productsFlagship?.subheading ||
                      "Sri Lanka's Dedicated Genuine Software & Digital Subscriptions Platform"}
                  </p>
                </div>
                <a
                  href="https://digitalhub.lk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-brand-orange hover:bg-brand-orangeHover text-white font-semibold text-sm shadow-md transition-all self-start md:self-auto"
                >
                  <span>Visit digitalhub.lk</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <h3 className="text-lg font-bold text-brand-dark">
                    Direct &amp; Transparent Software Licensing
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    {productsFlagship?.contentBody ||
                      "Operated under Nexilanka International, Digital Hub provides a secure and reliable platform for Sri Lankan professionals, students, and businesses to obtain authentic software keys and digital subscriptions with local customer support."}
                  </p>
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center gap-2.5 text-sm text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Instant email delivery for genuine license activation keys</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-sm text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Direct personal account upgrades for cloud subscriptions</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-sm text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Local payment support and technical onboarding assistance</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-sm text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Transparent warranty coverage and replacement guarantees</span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 to-brand-dark text-white p-6 rounded-xl space-y-4">
                  <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Platform Verification</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Digital Hub is an active commercial subsidiary operated by Nexilanka International (Pvt) Ltd. All licenses and activations are provided in accordance with vendor terms of service.
                  </p>
                  <div className="pt-2 border-t border-slate-700 text-xs text-slate-400">
                    <span className="font-mono text-amber-300">Live URL:</span> https://digitalhub.lk
                  </div>
                </div>
              </div>
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* Categories Catalog */}
      <div className="space-y-6">
        <div className="space-y-1">
          <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
            Solutions Catalog
          </span>
          <h2 className="text-2xl font-bold text-brand-dark">
            Software Domains Facilitated by Digital Hub
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {catalogProducts && catalogProducts.length > 0 ? (
            catalogProducts.map((prod) => (
              <div
                key={prod.id}
                className="bg-white p-6 rounded-xl border border-brand-border shadow-soft space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-brand-orange uppercase tracking-wider">
                      {prod.category}
                    </span>
                    {prod.pricingNote && (
                      <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {prod.pricingNote}
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-brand-dark text-lg">{prod.title}</h3>
                  <p className="text-xs font-semibold text-brand-ocean">{prod.tagline}</p>
                  <p className="text-sm text-slate-600 leading-relaxed">{prod.description}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-medium">Genuine Software Subscriptions</span>
                  {prod.externalStoreUrl && (
                    <a
                      href={prod.externalStoreUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue hover:text-brand-orange transition-colors"
                    >
                      <span>Explore Catalog</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))
          ) : (
            defaultCategories.map((cat, i) => (
              <div
                key={i}
                className="bg-white p-6 rounded-xl border border-brand-border shadow-soft space-y-3"
              >
                <h3 className="font-bold text-brand-dark text-lg">{cat.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{cat.desc}</p>
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs text-slate-500 font-medium">Examples:</p>
                  <p className="text-xs text-brand-ocean font-semibold mt-0.5">{cat.examples}</p>
                </div>
              </div>
            ))
          )}
        </div>

      </div>

      {/* Planned Ecosystem Platforms (Placeholders) */}
      <div className="bg-slate-100/80 rounded-2xl p-8 border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-orange" />
            <h3 className="font-bold text-brand-dark text-lg">Upcoming Proprietary Platforms</h3>
          </div>
          <DemoBadge label="FUTURE PIPELINE" />
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Nexilanka International is actively researching internal digital productivity tools, API management middleware, and developer frameworks. These platforms will be announced upon formal release.
        </p>
      </div>
    </div>
  );
}
