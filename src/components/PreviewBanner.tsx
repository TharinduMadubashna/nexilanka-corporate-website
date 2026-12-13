'use client';

import React from 'react';
import Link from 'next/link';
import { Eye, XCircle, ArrowLeft } from 'lucide-react';

export function PreviewBanner({ isPreview = false }: { isPreview?: boolean }) {
  if (!isPreview) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] bg-amber-500 text-slate-950 font-medium px-4 py-2 shadow-lg flex items-center justify-between text-xs sm:text-sm">
      <div className="flex items-center space-x-2">
        <span className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-950 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-slate-950"></span>
        </span>
        <Eye className="w-4 h-4 text-slate-950" />
        <span>
          <strong className="font-bold">LIVE DRAFT PREVIEW:</strong> You are viewing unpublished draft content. Public visitors cannot see these changes.
        </span>
      </div>
      <div className="flex items-center space-x-3">
        <Link
          href="/admin/sections"
          className="hidden sm:inline-flex items-center space-x-1 text-slate-950 underline hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to CMS</span>
        </Link>
        <a
          href="/api/admin/preview/exit"
          className="inline-flex items-center space-x-1 bg-slate-950 hover:bg-slate-900 text-white font-semibold px-3 py-1 rounded shadow transition-colors"
        >
          <XCircle className="w-3.5 h-3.5 text-amber-400" />
          <span>Exit Preview</span>
        </a>
      </div>
    </div>
  );
}
