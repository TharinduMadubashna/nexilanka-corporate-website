'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';

interface WhatsAppSettings {
  whatsapp_widget_active?: string;
  whatsapp_number?: string;
  whatsapp_default_message?: string;
}

export const WhatsAppWidget: React.FC = () => {
  const pathname = usePathname();
  const [settings, setSettings] = useState<WhatsAppSettings | null>(null);

  useEffect(() => {
    // If on any admin page, do not fetch or render
    if (pathname?.startsWith('/admin')) {
      return;
    }

    fetch('/api/public/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.success && data.settings) {
          setSettings(data.settings);
        }
      })
      .catch(() => {
        // Silently handle public fetch failures
      });
  }, [pathname]);

  // Executive Directive: Exclude from admin pages
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  // Executive Directive: Widget strictly disabled unless explicitly active ('1')
  if (!settings || settings.whatsapp_widget_active !== '1') {
    return null;
  }

  const rawNumber = (settings.whatsapp_number || '').trim();

  // Executive Directive: Strict Placeholder Guard
  // Never render widget if number is empty, matches demo placeholder (+94771234567), or contains placeholder text
  if (
    !rawNumber ||
    rawNumber === '+94771234567' ||
    rawNumber.includes('1234567') ||
    rawNumber.toLowerCase().includes('demo') ||
    rawNumber.toLowerCase().includes('placeholder')
  ) {
    return null;
  }

  // Clean number for wa.me URL (strip +, spaces, dashes)
  const sanitizedNumber = rawNumber.replace(/[^0-9]/g, '');
  if (sanitizedNumber.length < 8) {
    return null;
  }

  const defaultMsg =
    settings.whatsapp_default_message ||
    'Hello Nexilanka team, I would like to inquire about your enterprise digital services.';
  const waUrl = `https://wa.me/${sanitizedNumber}?text=${encodeURIComponent(defaultMsg)}`;

  return (
    <div className="fixed bottom-6 right-6 z-50 print:hidden">
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Nexilanka on WhatsApp"
        className="group relative flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] text-white shadow-2xl hover:scale-105 hover:bg-[#20bd5a] transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-[#25D366]/40"
      >
        {/* Subtle Ambient Pulse Ring */}
        <span className="absolute -inset-1 rounded-full bg-[#25D366] opacity-30 group-hover:animate-ping pointer-events-none" />

        {/* WhatsApp Icon */}
        <MessageCircle className="w-7 h-7 relative z-10 fill-current" />

        {/* Tooltip on Hover */}
        <span className="absolute right-16 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl bg-slate-900/90 text-white text-xs font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none shadow-lg">
          Chat on WhatsApp
        </span>
      </a>
    </div>
  );
};
