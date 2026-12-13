"use client";

import React from "react";
import Link from "next/link";
import { Briefcase, HeartHandshake, Zap, GraduationCap, ArrowRight } from "lucide-react";
import { DemoBadge } from "@/components/DemoBadge";
import { PublicSectionContent } from "@/lib/cms/public";
import { VisualBackgroundLayer } from "@/components/cms/VisualBackgroundLayer";
import { SectionVisualWrapper } from "@/components/cms/SectionVisualWrapper";

export function CareersClientView({
  initialSections = [],
  isPreview = false,
}: {
  initialSections?: PublicSectionContent[];
  isPreview?: boolean;
}) {
  const careersHero = initialSections.find((s) => s.sectionKey === "careers_hero");
  const careersCulture = initialSections.find((s) => s.sectionKey === "careers_culture");

  const perks = [
    {
      icon: <Zap className="w-6 h-6 text-brand-orange" />,
      title: "Impact-Driven Projects",
      desc: "Work on real-world web engineering platforms and modern digital commerce solutions.",
    },
    {
      icon: <GraduationCap className="w-6 h-6 text-brand-blue" />,
      title: "Continuous Learning",
      desc: "Dedicated time and subscriptions to stay current with modern frameworks, cloud architectures, and AI tools.",
    },
    {
      icon: <HeartHandshake className="w-6 h-6 text-brand-orange" />,
      title: "Collaborative Culture",
      desc: "Respectful, transparent teamwork where engineering rigor and creative design are equally valued.",
    },
  ];

  const openings = [
    {
      title: "Senior Fullstack Engineer (Next.js & TypeScript)",
      department: "Technology & Engineering",
      type: "Full-Time / Hybrid",
      location: "Sri Lanka",
      desc: "Lead web architecture, building scalable React/Next.js components and backend RESTful endpoints with strong adherence to automated QA.",
    },
    {
      title: "UI/UX & Design Systems Specialist",
      department: "Design & Product",
      type: "Full-Time / Remote",
      location: "Sri Lanka",
      desc: "Create responsive design systems, interactive component tokens, and client wireframes in coordination with engineering.",
    },
    {
      title: "Technical Client Support Specialist",
      department: "Operations & Delivery",
      type: "Full-Time",
      location: "Sri Lanka",
      desc: "Assist client onboarding, license activations, and resolve customer support inquiries across our platform ecosystems.",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Header (careers_hero) */}
      {careersHero?.isVisible !== false && (
        <div className="relative overflow-hidden text-center space-y-4 max-w-3xl mx-auto">
          <VisualBackgroundLayer customStyles={careersHero?.customStyles} />
          <SectionVisualWrapper customStyles={careersHero?.customStyles}>
            <div className="relative z-10 space-y-4">
              <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                {careersHero?.badgeText || "Careers at Nexilanka"}
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark">
                {careersHero?.heading || "Build the Future of Digital Solutions With Us"}
              </h1>
              <p className="text-slate-600 text-base leading-relaxed">
                {careersHero?.subheading ||
                  "Join our growing multidisciplinary team in Sri Lanka. We are always looking for passionate engineers, designers, and operational problem solvers."}
              </p>
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* Perks Grid (careers_culture) */}
      {careersCulture?.isVisible !== false && (
        <div className="relative overflow-hidden space-y-6">
          <VisualBackgroundLayer customStyles={careersCulture?.customStyles} />
          <SectionVisualWrapper customStyles={careersCulture?.customStyles}>
            <div className="relative z-10 space-y-6">
              {(careersCulture?.heading || careersCulture?.badgeText) && (
                <div className="text-center space-y-2">
                  <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                    {careersCulture?.badgeText || "Our Culture"}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark">
                    {careersCulture?.heading || "Impact, Autonomy, and Continuous Learning"}
                  </h2>
                  {careersCulture?.subheading && (
                    <p className="text-slate-600 text-sm max-w-2xl mx-auto">
                      {careersCulture.subheading}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {perks.map((p, i) => (
                  <div
                    key={i}
                    className="bg-white p-8 rounded-xl border border-brand-border shadow-soft space-y-3"
                  >
                    <div className="p-3 bg-slate-50 rounded-lg inline-block">{p.icon}</div>
                    <h3 className="font-bold text-brand-dark text-lg">{p.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{p.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* Openings Section */}
      <div id="openings" className="space-y-6 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-2xl font-bold text-brand-dark">Current Opportunities</h2>
            <p className="text-xs text-slate-500">Sample open role postings for demonstration</p>
          </div>
          <DemoBadge label="SAMPLE OPENINGS" />
        </div>

        <div className="space-y-4">
          {openings.map((job, idx) => (
            <div
              key={idx}
              className="bg-white p-6 sm:p-8 rounded-xl border border-brand-border shadow-soft hover:shadow-card hover:border-blue-200 transition-all flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-blue-50 text-brand-blue border border-blue-100">
                    {job.department}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-slate-100 text-slate-700">
                    {job.type}
                  </span>
                  <span className="text-xs text-slate-500">{job.location}</span>
                </div>
                <h3 className="text-lg font-bold text-brand-dark">{job.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{job.desc}</p>
              </div>

              <div className="shrink-0">
                <Link
                  href={careersHero?.primaryCtaUrl || "/contact"}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-blue hover:bg-brand-ocean text-white font-semibold text-xs shadow-sm transition-all"
                >
                  <span>{careersHero?.primaryCtaLabel || "Apply Now (Demo)"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
