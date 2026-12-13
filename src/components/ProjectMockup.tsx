"use client";

import React from "react";
import {
  Globe,
  Monitor,
  Smartphone,
  Layers,
  ArrowUpRight,
  Shield,
  Activity,
  CheckCircle,
  Calendar,
  Sparkles,
  ShoppingBag,
  Star,
  Search,
} from "lucide-react";

interface ProjectMockupProps {
  projectId: string;
  className?: string;
}

export const ProjectMockup: React.FC<ProjectMockupProps> = ({ projectId, className = "" }) => {
  switch (projectId) {
    case "aura-luxury-resorts":
      return (
        <div className={`relative overflow-hidden rounded-xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-2xl ${className}`}>
          {/* Browser Chrome Header */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block"></span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-800 text-[11px] text-slate-300 font-mono">
              <Globe className="w-3 h-3 text-cyan-400" />
              <span>https://aura-villas.demo.nexilanka.com</span>
            </div>
            <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">Concept Demo</div>
          </div>

          {/* Luxury Resort Web Hero Preview */}
          <div className="p-6 space-y-5 bg-gradient-to-b from-[#002D4A] via-[#004B7A] to-[#0A1A24]">
            <div className="flex items-center justify-between text-xs border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-serif tracking-widest text-lg font-bold text-amber-200">AURA</span>
                <span className="text-[10px] uppercase tracking-widest text-slate-300">Sanctuary &bull; Mirissa</span>
              </div>
              <div className="flex items-center gap-3 text-slate-300 text-[11px]">
                <span>Suites</span>
                <span>Experiences</span>
                <span className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-bold text-[10px]">Book Suite</span>
              </div>
            </div>

            <div className="space-y-2 max-w-sm">
              <span className="inline-block px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-semibold tracking-wider uppercase">
                Private Oceanfront Villas
              </span>
              <h4 className="text-xl font-serif font-bold text-white leading-tight">
                Where Sapphire Waves Meet Secluded Luxury
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Experience bespoke tropical hospitality with panoramic Indian Ocean views, private plunge pools, and world-class dining.
              </p>
            </div>

            {/* Interactive Booking Widget Simulation */}
            <div className="p-3 rounded-lg bg-white/10 backdrop-blur-md border border-white/20 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-1.5 rounded bg-white/5">
                <p className="text-[9px] text-slate-300 uppercase">Check In</p>
                <p className="font-bold text-amber-200">14 Nov 2026</p>
              </div>
              <div className="p-1.5 rounded bg-white/5">
                <p className="text-[9px] text-slate-300 uppercase">Guests</p>
                <p className="font-bold text-amber-200">2 Adults</p>
              </div>
              <div className="p-1.5 rounded bg-amber-500 text-slate-950 font-bold flex items-center justify-center cursor-pointer text-[11px]">
                Reserve Villa
              </div>
            </div>

            {/* Feature Badges */}
            <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-300">
              <span className="flex items-center gap-1"><Star className="w-3 h-3 text-amber-400 fill-amber-400" /> 5-Star Experience</span>
              <span>&bull;</span>
              <span>Instant Confirmation</span>
              <span>&bull;</span>
              <span className="text-emerald-400 font-semibold">Best Rate Guaranteed</span>
            </div>
          </div>
        </div>
      );

    case "apex-logistics-cloud":
      return (
        <div className={`relative overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900 text-white shadow-2xl ${className}`}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950 border-b border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-brand-orange animate-ping"></div>
              <span className="font-bold tracking-wide text-white">APEX LOGISTICS OPS</span>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono">
              <Activity className="w-3 h-3" />
              <span>LIVE TRACKING NODE</span>
            </div>
          </div>

          {/* Logistics Dashboard Simulation */}
          <div className="p-5 space-y-4 bg-gradient-to-b from-slate-900 via-slate-900 to-[#121E28]">
            <div className="flex items-center justify-between bg-slate-800/80 p-3 rounded-lg border border-slate-700">
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-mono">Waybill Number</p>
                <p className="font-mono text-sm font-bold text-amber-400">APX-LK-90248-CMB</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-400 uppercase font-mono">Vessel / Carrier</p>
                <p className="font-bold text-xs text-white">Colombo Express V.44</p>
              </div>
            </div>

            {/* Tracking Milestones */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Transit Progress</p>
              <div className="grid grid-cols-4 gap-1.5 text-center text-[10px]">
                <div className="p-2 rounded bg-emerald-950 border border-emerald-600 text-emerald-300 font-semibold">
                  Port Origin ✓
                </div>
                <div className="p-2 rounded bg-emerald-950 border border-emerald-600 text-emerald-300 font-semibold">
                  Customs Cleared ✓
                </div>
                <div className="p-2 rounded bg-amber-950 border border-amber-500 text-amber-300 font-bold animate-pulse">
                  In Transit
                </div>
                <div className="p-2 rounded bg-slate-800 border border-slate-700 text-slate-400">
                  Destination
                </div>
              </div>
            </div>

            {/* Metric Counters */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="p-2 bg-slate-800/50 rounded border border-slate-700/50">
                <p className="text-[9px] text-slate-400">Container Gross</p>
                <p className="font-mono text-xs font-bold text-white">24,800 KG</p>
              </div>
              <div className="p-2 bg-slate-800/50 rounded border border-slate-700/50">
                <p className="text-[9px] text-slate-400">Temp Sensor</p>
                <p className="font-mono text-xs font-bold text-cyan-300">4.2°C Stable</p>
              </div>
              <div className="p-2 bg-slate-800/50 rounded border border-slate-700/50">
                <p className="text-[9px] text-slate-400">ETA Colombo Port</p>
                <p className="font-mono text-xs font-bold text-amber-400">18:40 UTC</p>
              </div>
            </div>
          </div>
        </div>
      );

    case "veloce-ceylon-teas":
      return (
        <div className={`relative overflow-hidden rounded-xl border border-emerald-900/40 bg-gradient-to-br from-emerald-950 to-slate-900 text-white shadow-2xl ${className}`}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950 border-b border-emerald-900/60 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="font-serif tracking-widest text-amber-300 font-bold">VELOCE CEYLON</span>
              <span className="text-[10px] text-emerald-400 font-mono">EST. 1894 &bull; NUWARA ELIYA</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
              E-Commerce &amp; Meta Ads
            </span>
          </div>

          {/* Storefront & Ad Creative Simulation */}
          <div className="p-5 space-y-4">
            <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-900/60 to-slate-900 border border-emerald-700/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-widest text-amber-300 font-semibold">Single Estate Reserve</span>
                <span className="text-xs font-bold text-amber-200">USD $38.00</span>
              </div>
              <h4 className="text-base font-serif font-bold text-white">Silver Tips Ceylon High-Grown</h4>
              <p className="text-xs text-emerald-200/80 leading-relaxed">
                Hand-plucked tender buds dried under early morning mist. Packaged in nitrogen-sealed gold canisters.
              </p>
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-1 text-[11px] text-amber-400">
                  <Star className="w-3 h-3 fill-amber-400" />
                  <Star className="w-3 h-3 fill-amber-400" />
                  <Star className="w-3 h-3 fill-amber-400" />
                  <Star className="w-3 h-3 fill-amber-400" />
                  <Star className="w-3 h-3 fill-amber-400" />
                  <span className="text-[10px] text-slate-300">(248 Reviews)</span>
                </div>
                <button className="px-3 py-1 bg-amber-500 text-slate-950 font-bold rounded text-xs flex items-center gap-1">
                  <ShoppingBag className="w-3 h-3" />
                  <span>Add to Cart</span>
                </button>
              </div>
            </div>

            {/* Campaign Metrics Simulation */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
              <div>
                <p className="text-[9px] text-slate-400">Target ROAS</p>
                <p className="font-bold text-emerald-400">4.2x</p>
              </div>
              <div>
                <p className="text-[9px] text-slate-400">Ad Click-Through</p>
                <p className="font-bold text-cyan-300">3.8%</p>
              </div>
              <div>
                <p className="text-[9px] text-slate-400">Target Geographies</p>
                <p className="font-bold text-amber-300">UK / EU / US</p>
              </div>
            </div>
          </div>
        </div>
      );

    case "novus-fintech":
      return (
        <div className={`relative overflow-hidden rounded-xl border border-slate-700 bg-slate-950 text-white shadow-2xl ${className}`}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-gradient-to-tr from-brand-orange to-brand-blue flex items-center justify-center text-[10px] font-black text-white">
                N
              </div>
              <span className="font-bold tracking-wider text-slate-200">NOVUS DESIGN SYSTEM</span>
            </div>
            <span className="text-[10px] font-mono text-amber-400">v2.4 BRAND TOKENS</span>
          </div>

          {/* Design System UI Mockup */}
          <div className="p-5 space-y-4 bg-gradient-to-b from-slate-950 via-[#18202A] to-slate-950">
            {/* Color Palette Swatches */}
            <div className="space-y-1.5">
              <p className="text-[10px] text-slate-400 uppercase font-semibold">Primary Color Tokens</p>
              <div className="grid grid-cols-5 gap-1.5">
                <div className="h-8 rounded bg-[#004B7A] flex items-end p-1 text-[8px] font-mono text-white/80">#004B7A</div>
                <div className="h-8 rounded bg-[#005A89] flex items-end p-1 text-[8px] font-mono text-white/80">#005A89</div>
                <div className="h-8 rounded bg-[#FF7A00] flex items-end p-1 text-[8px] font-mono text-white/80">#FF7A00</div>
                <div className="h-8 rounded bg-[#212C2F] flex items-end p-1 text-[8px] font-mono text-white/80">#212C2F</div>
                <div className="h-8 rounded bg-slate-100 flex items-end p-1 text-[8px] font-mono text-slate-800">#FFFFFF</div>
              </div>
            </div>

            {/* Mobile App UI Card Simulation */}
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-700/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Corporate Treasury Balance</span>
                <span className="text-[10px] text-emerald-400 font-mono">+14.2%</span>
              </div>
              <p className="text-lg font-bold font-mono text-white">$ 1,429,850.00</p>
              <div className="flex items-center gap-2 pt-1">
                <span className="px-2 py-0.5 rounded bg-brand-orange text-white text-[9px] font-bold">Transfer</span>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[9px]">Exchange</span>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[9px]">Statements</span>
              </div>
            </div>

            {/* Brand Deliverables Checklist */}
            <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-300">
              <div className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-orange" /> Vector Master Files</div>
              <div className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-orange" /> Corporate Stationery</div>
              <div className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-orange" /> Mobile UI Kit (Figma)</div>
              <div className="flex items-center gap-1.5"><CheckCircle className="w-3 h-3 text-brand-orange" /> Brand Guidelines Book</div>
            </div>
          </div>
        </div>
      );

    case "ceylanix-agro-exports":
      return (
        <div className={`relative overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-white shadow-2xl ${className}`}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950 border-b border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-bold text-white">ENTERPRISE MAIL &amp; DNS SECURITY</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono">
              STATUS: SECURED
            </span>
          </div>

          {/* DNS & Mailbox Health Simulation */}
          <div className="p-5 space-y-4 bg-gradient-to-b from-slate-900 to-slate-950">
            <div className="p-3 rounded-lg bg-slate-800/80 border border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-mono">Domain: @ceylanix-agro.com</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> 100% Authenticated
                </span>
              </div>
              <div className="space-y-1 font-mono text-[11px]">
                <div className="flex items-center justify-between p-1 bg-slate-900 rounded">
                  <span className="text-slate-300">SPF Record (v=spf1 ip4:...)</span>
                  <span className="text-emerald-400 font-bold">PASS</span>
                </div>
                <div className="flex items-center justify-between p-1 bg-slate-900 rounded">
                  <span className="text-slate-300">DKIM Signature (2048-bit RSA)</span>
                  <span className="text-emerald-400 font-bold">VALID</span>
                </div>
                <div className="flex items-center justify-between p-1 bg-slate-900 rounded">
                  <span className="text-slate-300">DMARC Policy (p=reject; pct=100)</span>
                  <span className="text-emerald-400 font-bold">ENFORCED</span>
                </div>
              </div>
            </div>

            {/* Mailbox Features */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 bg-slate-800/40 rounded border border-slate-700/60">
                <p className="text-[9px] text-slate-400">Total Mailboxes</p>
                <p className="font-mono text-xs font-bold text-white">45 Accounts</p>
              </div>
              <div className="p-2 bg-slate-800/40 rounded border border-slate-700/60">
                <p className="text-[9px] text-slate-400">Inbound Filter</p>
                <p className="font-mono text-xs font-bold text-emerald-400">Zero Spam</p>
              </div>
              <div className="p-2 bg-slate-800/40 rounded border border-slate-700/60">
                <p className="text-[9px] text-slate-400">Client Sync</p>
                <p className="font-mono text-xs font-bold text-cyan-300">Outlook / iOS</p>
              </div>
            </div>
          </div>
        </div>
      );

    case "starlight-academy":
      return (
        <div className={`relative overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-white shadow-2xl ${className}`}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-950 border-b border-slate-800 text-xs">
            <div className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-brand-orange" />
              <span className="font-bold text-white">STARLIGHT ADMISSIONS PORTAL</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-brand-orange/20 text-brand-orange text-[10px] font-mono">
              CLOUD EDGE NODE
            </span>
          </div>

          {/* Education Portal Preview */}
          <div className="p-5 space-y-4 bg-gradient-to-b from-[#101D2C] to-slate-950">
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-semibold text-amber-400 tracking-wider">
                Fall Semester Admissions Open
              </span>
              <h4 className="text-base font-bold text-white">
                Faculty of Computing &amp; Engineering
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Explore 14 accredited degree programs with real-time intake seat tracking and digital application submission.
              </p>
            </div>

            {/* Course Selector Simulation */}
            <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">BSc (Hons) Software Engineering</span>
                <span className="text-[10px] text-emerald-400 font-mono">Seats Available</span>
              </div>
              <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                <div className="bg-brand-orange h-full w-[72%]"></div>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>Application Deadline: Dec 15</span>
                <span className="text-amber-300 font-bold">Apply Online →</span>
              </div>
            </div>

            {/* Architecture Metrics */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 bg-slate-800/40 rounded border border-slate-700/60">
                <p className="text-[9px] text-slate-400">Concurrent Scale</p>
                <p className="font-mono text-xs font-bold text-white">10,000 Users</p>
              </div>
              <div className="p-2 bg-slate-800/40 rounded border border-slate-700/60">
                <p className="text-[9px] text-slate-400">Edge Caching</p>
                <p className="font-mono text-xs font-bold text-emerald-400">94% Hit</p>
              </div>
              <div className="p-2 bg-slate-800/40 rounded border border-slate-700/60">
                <p className="text-[9px] text-slate-400">Form Submission</p>
                <p className="font-mono text-xs font-bold text-cyan-300">0.2s</p>
              </div>
            </div>
          </div>
        </div>
      );

    default:
      return (
        <div className={`p-6 bg-slate-900 rounded-xl text-white border border-slate-800 ${className}`}>
          <p className="text-xs text-slate-400 uppercase font-mono">Concept Demo Mockup</p>
          <p className="font-bold text-sm text-white">Nexilanka Digital Agency Portfolio</p>
        </div>
      );
  }
};
