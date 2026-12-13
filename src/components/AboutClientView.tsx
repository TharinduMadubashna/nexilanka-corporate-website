"use client";

import React from "react";
import { ShieldCheck, Target, Users, Building, Compass } from "lucide-react";
import { DemoBadge } from "@/components/DemoBadge";
import { PublicSectionContent } from "@/lib/cms/public";
import { VisualBackgroundLayer } from "@/components/cms/VisualBackgroundLayer";
import { SectionVisualWrapper } from "@/components/cms/SectionVisualWrapper";

export function AboutClientView({
  initialSections = [],
  isPreview = false,
}: {
  initialSections?: PublicSectionContent[];
  isPreview?: boolean;
}) {
  const aboutIntro = initialSections.find((s) => s.sectionKey === "about_intro");
  const coreValues = initialSections.find((s) => s.sectionKey === "core_values");
  const leadershipSection = initialSections.find((s) => s.sectionKey === "leadership");

  const leadershipPlaceholders = [
    {
      name: "Executive Leadership",
      role: "Managing Director / CEO",
      bio: "Directs overall technology roadmap, corporate strategy, and organizational governance for Nexilanka International.",
      avatar: "/assets/team/avatar-ceo.svg",
    },
    {
      name: "Engineering Lead",
      role: "Head of Technology & Solutions",
      bio: "Oversees enterprise architecture, cloud systems, and technical quality standards across all digital deliverables.",
      avatar: "/assets/team/avatar-tech.svg",
    },
    {
      name: "Operations & Delivery Lead",
      role: "Head of Operations & Partnerships",
      bio: "Manages enterprise client fulfillment pipelines, service level agreements, and subsidiary brand coordination.",
      avatar: "/assets/team/avatar-ops.svg",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Page Header (about_intro) */}
      {aboutIntro?.isVisible !== false && (
        <div className="relative overflow-hidden w-full max-w-5xl mx-auto space-y-4">
          <VisualBackgroundLayer customStyles={aboutIntro?.customStyles} />
          <SectionVisualWrapper customStyles={aboutIntro?.customStyles}>
            <div className="relative z-10 space-y-4">
              <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                {aboutIntro?.badgeText || "About Nexilanka International"}
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark">
                {aboutIntro?.heading || "Building Dependable Digital Solutions with Integrity"}
              </h1>
              <p className="text-slate-600 text-base leading-relaxed">
                {aboutIntro?.contentBody ||
                  aboutIntro?.subheading ||
                  "Nexilanka International (Pvt) Ltd is an emerging technology enterprise headquartered in Sri Lanka, focusing on software engineering, cloud architecture, and modern digital platforms."}
              </p>
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* Corporate Story & Principles (core_values) */}
      {coreValues?.isVisible !== false && (
        <div className="relative overflow-hidden space-y-6">
          <VisualBackgroundLayer customStyles={coreValues?.customStyles} />
          <SectionVisualWrapper customStyles={coreValues?.customStyles}>
            <div className="relative z-10 space-y-6">
              {(coreValues?.heading || coreValues?.badgeText) && (
                <div className="text-center space-y-2">
                  <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                    {coreValues?.badgeText || "Core Principles"}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark">
                    {coreValues?.heading || "Engineering Precision & Unconditional Transparency"}
                  </h2>
                  {coreValues?.subheading && (
                    <p className="text-slate-600 text-sm max-w-2xl mx-auto">
                      {coreValues.subheading}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="bg-white p-8 rounded-xl border border-brand-border shadow-soft space-y-4">
                  <div className="p-3 bg-blue-50 rounded-lg inline-block text-brand-blue">
                    <Compass className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-brand-dark">Our Mission</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    To provide robust, modern digital engineering and accessible software licensing facilitation that empowers businesses and individuals to thrive in an increasingly connected world.
                  </p>
                </div>

                <div className="bg-white p-8 rounded-xl border border-brand-border shadow-soft space-y-4">
                  <div className="p-3 bg-amber-50 rounded-lg inline-block text-brand-orange">
                    <Target className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-brand-dark">Our Vision</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    To become a trusted, internationally recognized technology brand known for engineering discipline, ethical client partnerships, and continuous technical innovation.
                  </p>
                </div>

                <div className="bg-white p-8 rounded-xl border border-brand-border shadow-soft space-y-4">
                  <div className="p-3 bg-slate-50 rounded-lg inline-block text-slate-700">
                    <ShieldCheck className="w-6 h-6 text-brand-blue" />
                  </div>
                  <h3 className="text-xl font-bold text-brand-dark">Core Values</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Transparency, code quality, security by design, and strict respect for client data privacy guide every technological endeavor we undertake.
                  </p>
                </div>
              </div>
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* Corporate Registry Card (Placeholder) */}
      <div className="bg-white rounded-2xl border border-brand-border p-8 shadow-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-xl font-bold text-brand-dark">Corporate Registration &amp; Legal Profile</h3>
            <p className="text-xs text-slate-500">Official company entity records (Corporate governance profile)</p>
          </div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            Corporate Registry Record
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
            <p className="text-xs text-slate-500 font-semibold mb-1">Company Legal Name</p>
            <p className="font-bold text-brand-dark">Nexilanka International (Pvt) Ltd</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
            <p className="text-xs text-slate-500 font-semibold mb-1">Company Reg # (PV/BR)</p>
            <p className="font-mono text-slate-800 text-xs">PV-00294821 (Filing In Progress)</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
            <p className="text-xs text-slate-500 font-semibold mb-1">Jurisdiction</p>
            <p className="font-medium text-slate-800">Democratic Socialist Republic of Sri Lanka</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
            <p className="text-xs text-slate-500 font-semibold mb-1">Operating Model</p>
            <p className="font-medium text-slate-800">Private Limited Liability Company</p>
          </div>
        </div>
      </div>

      {/* Leadership Section (leadership) */}
      {leadershipSection?.isVisible !== false && (
        <div className="relative overflow-hidden space-y-6">
          <VisualBackgroundLayer customStyles={leadershipSection?.customStyles} />
          <SectionVisualWrapper customStyles={leadershipSection?.customStyles}>
            <div className="relative z-10 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                    {leadershipSection?.badgeText || "Governance & People"}
                  </span>
                  <h2 className="text-2xl font-bold text-brand-dark">
                    {leadershipSection?.heading || "Leadership & Management"}
                  </h2>
                  {leadershipSection?.subheading && (
                    <p className="text-xs text-slate-500 mt-1">{leadershipSection.subheading}</p>
                  )}
                </div>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-brand-blue border border-blue-200">
                  <Users className="w-3.5 h-3.5 mr-1 text-brand-orange" />
                  Corporate Leadership Team
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {leadershipPlaceholders.map((person, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-6 rounded-xl border border-brand-border shadow-soft space-y-4 hover:shadow-card hover:border-blue-200 transition-all duration-200"
                  >
                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-slate-200 shadow-sm bg-slate-900 flex-shrink-0">
                      <img src={person.avatar} alt={person.name} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <h3 className="font-bold text-brand-dark text-base">{person.name}</h3>
                      <p className="text-xs font-semibold text-brand-orange">{person.role}</p>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{person.bio}</p>
                  </div>
                ))}
              </div>
            </div>
          </SectionVisualWrapper>
        </div>
      )}
    </div>
  );
}
