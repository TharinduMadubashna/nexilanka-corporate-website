"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Compass,
  ArrowRight,
  Sparkles,
  Check,
  CheckCircle2,
  ExternalLink,
  Filter,
  Layers,
  Activity,
  Shield,
} from "lucide-react";
import { DemoBadge } from "@/components/DemoBadge";
import { ProjectMockup } from "@/components/ProjectMockup";
import { PORTFOLIO_PROJECTS, PortfolioProject } from "@/data/servicesData";
import { PublicSectionContent, PublicPortfolioProject } from "@/lib/cms/public";
import { VisualBackgroundLayer } from "@/components/cms/VisualBackgroundLayer";
import { SectionVisualWrapper } from "@/components/cms/SectionVisualWrapper";

export function PortfolioClientView({
  initialSections = [],
  initialProjects = [],
  isPreview = false,
}: {
  initialSections?: PublicSectionContent[];
  initialProjects?: PublicPortfolioProject[];
  isPreview?: boolean;
}) {
  const [selectedFilter, setSelectedFilter] = useState<string>("all");

  const portfolioHero = initialSections.find((s) => s.sectionKey === "portfolio_hero");
  const portfolioCaseStudies = initialSections.find((s) => s.sectionKey === "portfolio_case_studies");

  const categories = [
    { id: "all", label: "All Demonstrations" },
    { id: "web-development", label: "Web Development" },
    { id: "digital-marketing", label: "Digital Marketing" },
    { id: "graphic-design", label: "Branding & Design" },
    { id: "business-email", label: "Business Email" },
    { id: "it-cloud", label: "Cloud & Infrastructure" },
  ];

  // Use database-driven initialProjects if provided, else fallback to PORTFOLIO_PROJECTS
  const activeProjects = initialProjects && initialProjects.length > 0 ? initialProjects : PORTFOLIO_PROJECTS;

  const filteredProjects =
    selectedFilter === "all"
      ? activeProjects
      : activeProjects.filter((p) => p.serviceId === selectedFilter || p.category.toLowerCase().includes(selectedFilter.replace("-", " ")));


  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-20">
      {/* 1. Page Header (portfolio_hero) */}
      {portfolioHero?.isVisible !== false && (
        <div className="relative overflow-hidden text-center space-y-4 max-w-3xl mx-auto">
          <VisualBackgroundLayer customStyles={portfolioHero?.customStyles} />
          <SectionVisualWrapper customStyles={portfolioHero?.customStyles}>
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100 text-brand-blue text-xs font-bold uppercase tracking-wider">
                <Compass className="w-4 h-4 text-brand-orange" />
                <span>{portfolioHero?.badgeText || "Interactive Demonstrations"}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-brand-dark tracking-tight">
                {portfolioHero?.heading || "Concept Portfolio & Technical Showcases"}
              </h1>
              <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
                {portfolioHero?.subheading ||
                  "Explore realistic digital architecture, responsive web applications, high-converting marketing funnels, and brand identity systems developed to demonstrate our engineering capabilities."}
              </p>

              {/* Clear Demo Labeling Disclaimer */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs max-w-xl mx-auto flex items-center justify-center gap-2">
                <DemoBadge label="CONCEPT DEMOS" />
                <span>
                  <strong>Transparency Notice:</strong> All projects below are conceptual engineering demonstrations created to illustrate design quality and technical architecture.
                </span>
              </div>
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* 2. Interactive Filter Tabs */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedFilter(cat.id)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 ${
              selectedFilter === cat.id
                ? "bg-brand-orange text-white shadow-md scale-105"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-brand-blue"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* 3. Project Showcase Grid (portfolio_case_studies) */}
      {portfolioCaseStudies?.isVisible !== false && (
        <div className="relative overflow-hidden space-y-16">
          <VisualBackgroundLayer customStyles={portfolioCaseStudies?.customStyles} />
          <SectionVisualWrapper customStyles={portfolioCaseStudies?.customStyles}>
            <div className="relative z-10 space-y-16">
        {portfolioCaseStudies?.heading && (
          <div className="text-center space-y-2">
            {portfolioCaseStudies.badgeText && (
              <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                {portfolioCaseStudies.badgeText}
              </span>
            )}
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark">
              {portfolioCaseStudies.heading}
            </h2>
            {portfolioCaseStudies.subheading && (
              <p className="text-slate-600 text-sm max-w-2xl mx-auto">
                {portfolioCaseStudies.subheading}
              </p>
            )}
          </div>
        )}

        {filteredProjects.map((project, idx) => (
          <div
            key={project.id}
            id={project.id}
            className="bg-white rounded-3xl border border-brand-border p-8 sm:p-12 shadow-card grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-28"
          >
            {/* Visual Mockup Device (Left or Right alternation) */}
            <div className={`lg:col-span-7 ${idx % 2 === 1 ? "lg:order-2" : ""}`}>
              <div className="relative group">
                <ProjectMockup projectId={project.id} className="transition-transform duration-300 group-hover:scale-[1.01]" />
                <div className="absolute top-4 right-4 z-20">
                  <span className="px-3 py-1 rounded-full bg-slate-900/90 text-white text-[11px] font-bold border border-white/20 shadow-lg">
                    Concept Demonstration
                  </span>
                </div>
              </div>
            </div>

            {/* Project Details */}
            <div className={`lg:col-span-5 space-y-5 ${idx % 2 === 1 ? "lg:order-1" : ""}`}>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                  {project.category}
                </span>
                <span className="text-slate-400">&bull;</span>
                <DemoBadge label="CONCEPT DEMO" />
              </div>

              <div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-brand-dark">
                  {project.title}
                </h3>
                <p className="text-sm font-bold text-brand-ocean mt-1">
                  {project.tagline}
                </p>
              </div>

              <p className="text-slate-600 text-sm leading-relaxed">
                {project.description}
              </p>

              {/* Key Deliverables */}
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Architecture &amp; Scope
                </p>
                <ul className="space-y-2 text-xs text-slate-700">
                  {project.deliverables.map((del, dIdx) => (
                    <li key={dIdx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{del}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Performance & Spec Metrics */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                {project.stats.map((st, sIdx) => (
                  <div key={sIdx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-[10px] text-slate-500">{st.label}</p>
                    <p className="text-sm font-black text-brand-dark font-mono">{st.value}</p>
                  </div>
                ))}
              </div>

              {/* Tech Stack Tags & CTA */}
              <div className="pt-3 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-1.5">
                  {project.tags.map((t, tIdx) => (
                    <span
                      key={tIdx}
                      className="px-2.5 py-1 rounded-md bg-slate-100 text-[11px] font-medium text-slate-700"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <Link
                  href={`/portfolio/${project.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue hover:text-brand-ocean transition-colors"
                >
                  <span>Read Full Case Study</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-orange hover:text-brand-orangeHover transition-colors"
                >
                  <span>Build Similar Solution</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ))}
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* 4. Bottom Call To Action */}
      <section className="bg-gradient-to-br from-brand-dark to-slate-900 text-white rounded-3xl p-8 sm:p-14 text-center space-y-6 shadow-2xl">
        <div className="max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
            Ready to Build Your Project?
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
            Transform Your Enterprise Presence Today
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Whether you require an e-commerce platform, multi-channel marketing campaigns, complete visual branding, or domain email infrastructure, Nexilanka International delivers results.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <Link
            href="/contact"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm shadow-md transition-all"
          >
            <span>Request Project Proposal</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/services"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/20 transition-all"
          >
            <span>Review Service Pricing</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
