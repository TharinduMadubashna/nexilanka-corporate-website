import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Check, ChevronRight } from "lucide-react";
import { getPublicServices } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";

export const dynamic = "force-dynamic";

async function loadService(slug: string) {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const services = getPublicServices(isPreview);
  const service = services.find((s) => s.serviceCode === slug) ?? null;
  return { service, isPreview };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { service } = await loadService(slug);

  if (!service) {
    return {
      title: "Service Not Found",
      description: "The requested service could not be found.",
    };
  }

  return {
    title: service.title,
    description: service.tagline || service.description.slice(0, 155),
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { service, isPreview } = await loadService(slug);

  if (!service) {
    notFound();
  }

  const hasDemoPricing = service.packages.some((p) => p.isDemoPricing);

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="bg-white border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-brand-blue transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/services" className="hover:text-brand-blue transition-colors">Services</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-800 font-medium">{service.title}</span>
          </nav>

          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-blue-50 text-brand-blue text-xs font-bold border border-blue-100 uppercase tracking-wide">
                {service.shortTitle || service.title}
              </span>
              {isPreview && (
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                  PREVIEW DRAFT
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark tracking-tight leading-tight">
              {service.title}
            </h1>
            {service.tagline && (
              <p className="text-lg text-slate-600 leading-relaxed">{service.tagline}</p>
            )}
            <p className="text-base text-slate-700 leading-relaxed">{service.description}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-sm font-bold shadow-soft transition-all"
            >
              <span>Request a Proposal</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-300 text-brand-dark text-sm font-semibold hover:bg-slate-100 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Services</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        {service.subServices.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-brand-dark">What this covers</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {service.subServices.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 bg-white rounded-xl border border-slate-200 p-4"
                >
                  <Check className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-700 leading-relaxed">{item}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {service.features.length > 0 && (
          <section className="bg-gradient-to-br from-slate-50 to-blue-50/50 border border-blue-100/80 rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-brand-dark">Standards and delivery</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {service.features.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <Check className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{feat}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {service.packages.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-brand-dark">Packages</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Figures are read from the content management system, not hardcoded.
                </p>
              </div>
              <Link href="/pricing" className="text-sm font-semibold text-brand-blue hover:text-brand-ocean">
                Compare all pricing
              </Link>
            </div>

            {hasDemoPricing && (
              <p className="text-xs sm:text-sm rounded-xl border border-amber-300 bg-amber-50 text-amber-900 px-4 py-3 leading-relaxed">
                <strong>Illustrative pricing.</strong> These amounts are demo values used for
                layout and are not a quotation, offer, or binding price. A written quote follows
                a scoping discussion.
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {service.packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 ${
                    pkg.popular
                      ? "bg-slate-900 text-white shadow-xl ring-2 ring-brand-orange relative"
                      : "bg-white text-slate-800 border border-slate-200 hover:border-slate-300"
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
                      <h3 className={`text-lg font-bold mt-0.5 ${pkg.popular ? "text-white" : "text-brand-dark"}`}>
                        {pkg.name}
                      </h3>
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
                    {pkg.desc && (
                      <p className={`text-xs leading-relaxed ${pkg.popular ? "text-slate-300" : "text-slate-600"}`}>
                        {pkg.desc}
                      </p>
                    )}
                    {pkg.features.length > 0 && (
                      <ul className="space-y-2 text-xs">
                        {pkg.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${pkg.popular ? "text-amber-400" : "text-brand-orange"}`} />
                            <span className={pkg.popular ? "text-slate-200" : "text-slate-700"}>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="pt-6 mt-6 border-t border-slate-200/40">
                    <Link
                      href="/contact"
                      className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        pkg.popular
                          ? "bg-brand-orange hover:bg-brand-orangeHover text-white shadow-md"
                          : "bg-slate-900 hover:bg-slate-800 text-white"
                      }`}
                    >
                      <span>Request {pkg.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
