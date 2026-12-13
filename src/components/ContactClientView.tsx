"use client";

import React, { useState, useEffect } from "react";
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, Shield, Sparkles, AlertCircle, RefreshCw } from "lucide-react";
import { DemoBadge } from "@/components/DemoBadge";
import { PublicSectionContent } from "@/lib/cms/public";
import { VisualBackgroundLayer } from "@/components/cms/VisualBackgroundLayer";
import { SectionVisualWrapper } from "@/components/cms/SectionVisualWrapper";
import { EstimateWidget, type EstimatorService } from "@/components/EstimateWidget";

export function ContactClientView({
  initialSections = [],
  isPreview = false,
  estimatorServices = [],
}: {
  initialSections?: PublicSectionContent[];
  isPreview?: boolean;
  estimatorServices?: EstimatorService[];
}) {
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    company: "",
    service: "Web Development (From LKR 25,000)",
    budget: "LKR 30,000 - LKR 60,000",
    message: "",
  });

  const contactIntro = initialSections.find((s) => s.sectionKey === "contact_intro");
  const contactFaq = initialSections.find((s) => s.sectionKey === "contact_faq");

  const [settings, setSettings] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    fetch("/api/public/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.success && data.settings) {
          setSettings(data.settings);
        }
      })
      .catch(() => {});
  }, []);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          company: formData.company.trim(),
          serviceInterest: formData.service,
          budgetTier: formData.budget,
          message: formData.message.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit consultation inquiry.");
      }

      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    setError(null);
    setFormData({
      fullName: "",
      email: "",
      phone: "",
      company: "",
      service: "Web Development (From LKR 25,000)",
      budget: "LKR 30,000 - LKR 60,000",
      message: "",
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Header (contact_intro) */}
      {contactIntro?.isVisible !== false && (
        <div className="relative overflow-hidden text-center space-y-4 max-w-3xl mx-auto">
          <VisualBackgroundLayer customStyles={contactIntro?.customStyles} />
          <SectionVisualWrapper customStyles={contactIntro?.customStyles}>
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100 text-brand-blue text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-brand-orange" />
                <span>{contactIntro?.badgeText || "Contact & Studio Inquiries"}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-brand-dark tracking-tight">
                {contactIntro?.heading || "Let's Build Something Remarkable"}
              </h1>
              <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
                {contactIntro?.subheading ||
                  "Connect with our engineering and growth consultants to explore custom web development, digital marketing campaigns, brand identity systems, or cloud infrastructure."}
              </p>
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {estimatorServices.length > 0 && (
        <EstimateWidget
          services={estimatorServices}
          onUseEstimate={(summary) =>
            setFormData((prev) => ({
              ...prev,
              message: prev.message.trim() ? `${prev.message.trim()}\n\n${summary}` : summary,
            }))
          }
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Contact Info Column */}
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-white p-8 rounded-3xl border border-brand-border shadow-card space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-brand-dark">Direct Studio Channels</h2>
              <p className="text-xs text-slate-500 mt-1">Official corporate consultation &amp; engineering inquiry channels</p>
            </div>

            <ul className="space-y-6">
              <li className="flex items-start gap-4">
                <div className="p-3 bg-blue-50 rounded-xl text-brand-blue shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-brand-dark">Executive Office</h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {settings?.headquarters_address || "Level 14, World Trade Center, Colombo 01, Sri Lanka"}
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4">
                <div className="p-3 bg-amber-50 rounded-xl text-brand-orange shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-brand-dark">Corporate Consultation Hotline</h3>
                  {settings?.hotline_phone && !isPlaceholder(settings.hotline_phone) ? (
                    <p className="text-xs text-slate-600 mt-0.5 font-medium">{settings.hotline_phone}</p>
                  ) : (
                    <p className="text-xs text-slate-500 mt-0.5">Enterprise consultation available via inquiry booking</p>
                  )}
                </div>
              </li>

              <li className="flex items-start gap-4">
                <div className="p-3 bg-blue-50 rounded-xl text-brand-blue shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-brand-dark">Inquiries &amp; RFP Desk</h3>
                  {settings?.primary_email && !isPlaceholder(settings.primary_email) ? (
                    <p className="text-xs text-slate-600 mt-0.5 font-medium">{settings.primary_email}</p>
                  ) : (
                    <p className="text-xs text-slate-500 mt-0.5">Submit project requirements directly via the RFP form</p>
                  )}
                </div>
              </li>

              <li className="flex items-start gap-4">
                <div className="p-3 bg-slate-50 rounded-xl text-slate-700 shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-brand-dark">Studio Consultation Hours</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Monday – Friday: 9:00 AM – 6:00 PM (Sri Lanka Time)
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">Managed cloud clients receive 24/7 emergency incident coverage</p>
                </div>
              </li>
            </ul>
          </div>

          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex items-start gap-3">
            <Shield className="w-5 h-5 text-brand-blue shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 leading-relaxed">
              <strong>Data Privacy Guarantee:</strong> All project specifications and contact submissions are stored securely and remain strictly confidential under standard non-disclosure practices.
            </p>
          </div>
        </div>

        {/* Contact Form Column */}
        <div className="lg:col-span-7 bg-white p-8 sm:p-12 rounded-3xl border border-brand-border shadow-card">
          {submitted ? (
            <div className="text-center py-12 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-brand-dark">Inquiry Successfully Transmitted</h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                Thank you, <strong>{formData.fullName}</strong>. Your consultation request for <strong>{formData.service}</strong> has been securely recorded in our database. Our solutions desk will review your requirements and reach out within 1 business day.
              </p>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-left max-w-md mx-auto space-y-1 font-mono">
                <p><strong>Email:</strong> {formData.email}</p>
                <p><strong>Company:</strong> {formData.company || "Individual"}</p>
                <p><strong>Budget Tier:</strong> {formData.budget}</p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-ocean transition-all shadow-sm"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} id="contact-form" className="space-y-5 scroll-mt-28">
              <div className="space-y-1 border-b border-slate-100 pb-3">
                <h2 className="text-2xl font-extrabold text-brand-dark">Submit a Project Brief</h2>
                <p className="text-xs text-slate-500">Provide your requirements and our solutions team will respond with a tailored proposal.</p>
              </div>

              {error && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Kasun Fernando"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Work Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="name@company.com"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Phone / WhatsApp Contact
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+94 7X XXX XXXX"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Company / Organization *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    placeholder="e.g. Ceylon Logistics Ltd"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Service Pillar of Interest *
                  </label>
                  <select
                    value={formData.service}
                    onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm bg-white"
                  >
                    <option>Web Development (From LKR 25,000)</option>
                    <option>Digital Marketing &amp; Social Ads (From LKR 35,000/mo)</option>
                    <option>Graphic Design &amp; Brand Identity (From LKR 20,000)</option>
                    <option>Business Domain Email Solutions (From LKR 4,500/yr)</option>
                    <option>IT &amp; Cloud Infrastructure Solutions (From LKR 30,000)</option>
                    <option>Digital Hub Licensed Software Inquiries</option>
                    <option>Comprehensive Multi-Service Bundle</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Budget Estimate (Illustrative)
                  </label>
                  <select
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm bg-white"
                  >
                    <option>Under LKR 30,000 (Starter Scope)</option>
                    <option>LKR 30,000 - LKR 60,000 (Business Scope)</option>
                    <option>LKR 60,000 - LKR 100,000 (Professional Scope)</option>
                    <option>LKR 100,000+ (Enterprise Scope)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Message / Project Objectives *
                </label>
                <textarea
                  rows={5}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Describe your timeline, desired features, current pain points, or questions..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-blue text-sm"
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white font-bold text-sm shadow-md transition-all text-center disabled:opacity-75"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Transmitting Consultation Request...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Consultation Request</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>Direct transmission to database</span>
                <span className="font-semibold text-emerald-600">Active Form</span>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* FAQ Section (contact_faq) */}
      {contactFaq?.isVisible !== false && (
        <div className="relative overflow-hidden bg-slate-50 rounded-3xl border border-slate-200 p-8 sm:p-12 space-y-6">
          <VisualBackgroundLayer customStyles={contactFaq?.customStyles} />
          <SectionVisualWrapper customStyles={contactFaq?.customStyles}>
            <div className="relative z-10 space-y-6">
              <div className="text-center space-y-2 max-w-2xl mx-auto">
                <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                  {contactFaq?.badgeText || "Common Inquiries"}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark">
                  {contactFaq?.heading || "Frequently Asked Questions"}
                </h2>
                <p className="text-slate-600 text-sm">
                  {contactFaq?.contentBody ||
                    contactFaq?.subheading ||
                    "Everything you need to know about proposals, timelines, and technical onboarding."}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 max-w-4xl mx-auto text-sm">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <h3 className="font-bold text-brand-dark">What is your typical project kickoff timeline?</h3>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    Standard web development packages begin sprint discovery within 3–5 business days following formal proposal sign-off.
                  </p>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <h3 className="font-bold text-brand-dark">Do you offer post-launch technical warranty?</h3>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    Yes, all web engineering deployments include standard 14 to 30 days warranty coverage with optional managed cloud maintenance retainers.
                  </p>
                </div>
              </div>
            </div>
          </SectionVisualWrapper>
        </div>
      )}
    </div>
  );
}
