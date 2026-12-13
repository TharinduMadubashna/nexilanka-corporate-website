"use client";

import { useMemo, useState } from "react";
import { Calculator, ArrowRight } from "lucide-react";

export interface EstimatorPackage {
  id: number;
  name: string;
  price: string;
  cadence?: string;
  isDemoPricing: boolean;
}

export interface EstimatorService {
  serviceCode: string;
  title: string;
  packages: EstimatorPackage[];
}

interface EstimateWidgetProps {
  services: EstimatorService[];
  onUseEstimate: (summary: string) => void;
}

/** Extracts the first numeric amount from a published price string. */
function parseAmount(price: string): { amount: number; currency: "LKR" | "USD" } | null {
  const cleaned = price.replace(/,/g, "");
  const match = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const currency: "LKR" | "USD" = /lkr|rs\.?|₨/i.test(price) ? "LKR" : "USD";
  return { amount, currency };
}

function format(amount: number, currency: "LKR" | "USD") {
  try {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

export function EstimateWidget({ services, onUseEstimate }: EstimateWidgetProps) {
  const usableServices = services.filter((s) => s.packages.some((p) => parseAmount(p.price)));
  const [serviceCode, setServiceCode] = useState(usableServices[0]?.serviceCode ?? "");
  const [packageId, setPackageId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);

  const service = usableServices.find((s) => s.serviceCode === serviceCode) ?? null;
  const packages = service?.packages.filter((p) => parseAmount(p.price)) ?? [];
  const selected = packages.find((p) => p.id === packageId) ?? packages[0] ?? null;
  const parsed = selected ? parseAmount(selected.price) : null;

  const total = useMemo(() => {
    if (!parsed) return null;
    return parsed.amount * Math.max(1, quantity);
  }, [parsed, quantity]);

  const hasDemo = services.some((s) => s.packages.some((p) => p.isDemoPricing));

  if (usableServices.length === 0) {
    return (
      <section id="estimator" className="scroll-mt-28 bg-white rounded-3xl border border-brand-border p-8 shadow-card">
        <h2 className="text-xl font-bold text-brand-dark">Estimator</h2>
        <p className="text-sm text-slate-600 mt-2">
          No priced packages are published yet, so there is nothing to estimate. Send a brief and we
          will scope it directly.
        </p>
      </section>
    );
  }

  return (
    <section
      id="estimator"
      className="scroll-mt-28 bg-white rounded-3xl border border-brand-border p-6 sm:p-8 shadow-card space-y-5"
    >
      <div className="flex items-start gap-3">
        <div className="p-2.5 bg-blue-50 rounded-xl border border-blue-100">
          <Calculator className="w-5 h-5 text-brand-blue" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-brand-dark">Estimate your requirement</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Builds from published package values. The result is an estimate for discussion, not a
            quotation or an offer.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="estimate-service" className="block text-xs font-bold text-slate-700">
            Service
          </label>
          <select
            id="estimate-service"
            value={serviceCode}
            onChange={(e) => {
              setServiceCode(e.target.value);
              setPackageId(null);
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
          >
            {usableServices.map((s) => (
              <option key={s.serviceCode} value={s.serviceCode}>
                {s.title}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="estimate-package" className="block text-xs font-bold text-slate-700">
            Package
          </label>
          <select
            id="estimate-package"
            value={selected?.id ?? ""}
            onChange={(e) => setPackageId(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
          >
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} - {p.price}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="estimate-quantity" className="block text-xs font-bold text-slate-700">
            Quantity (units, pages or months)
          </label>
          <input
            id="estimate-quantity"
            type="number"
            min={1}
            max={50}
            step={1}
            value={quantity}
            onChange={(e) => {
              const next = Number(e.target.value);
              setQuantity(Number.isFinite(next) ? Math.min(50, Math.max(1, Math.round(next))) : 1);
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600">
          {selected ? `${selected.name} x ${quantity}` : "Select a package"}
        </span>
        <span className="text-xl font-black text-brand-dark font-mono">
          {total !== null && parsed ? format(total, parsed.currency) : "-"}
        </span>
      </div>

      {selected?.cadence && (
        <p className="text-[11px] text-slate-500">Package cadence: {selected.cadence}</p>
      )}

      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 leading-relaxed">
        {hasDemo ? "Illustrative demo prices are in use. " : ""}
        This estimate is arithmetic on displayed values only. It excludes taxes, third-party costs,
        content production and change requests, and it is not a quotation.
      </p>

      <button
        type="button"
        onClick={() => {
          if (!selected || total === null || !parsed) return;
          onUseEstimate(
            `Estimate request (not a quotation): ${service?.title ?? "Service"} - ${selected.name} x ${quantity} = ${format(total, parsed.currency)}. Please confirm scope and issue a formal quote.`
          );
          document.getElementById("contact-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-blue hover:bg-brand-ocean text-white text-sm font-bold shadow-soft transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
      >
        <span>Use this estimate in my enquiry</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </section>
  );
}
