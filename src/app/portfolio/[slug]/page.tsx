import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight } from "lucide-react";
import { getPublicPortfolioProjects } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { DemoBadge } from "@/components/DemoBadge";

export const dynamic = "force-dynamic";

async function loadProject(slug: string) {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const projects = getPublicPortfolioProjects(isPreview);
  const project = projects.find((p) => p.projectCode === slug) ?? null;
  return { project, isPreview };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { project } = await loadProject(slug);

  if (!project) {
    return {
      title: "Case Study Not Found",
      description: "The requested case study could not be found.",
    };
  }

  return {
    title: `${project.title} Case Study`,
    description: project.tagline || project.description.slice(0, 155),
  };
}

export default async function PortfolioDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { project, isPreview } = await loadProject(slug);

  if (!project) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="bg-white border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-brand-blue transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/portfolio" className="hover:text-brand-blue transition-colors">Portfolio</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-800 font-medium truncate max-w-xs sm:max-w-md">{project.title}</span>
          </nav>

          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                {project.category}
              </span>
              <DemoBadge label="CONCEPT DEMO" />
              {isPreview && (
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                  PREVIEW DRAFT
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark tracking-tight leading-tight">
              {project.title}
            </h1>
            {project.tagline && (
              <p className="text-lg font-bold text-brand-ocean">{project.tagline}</p>
            )}
            <p className="text-base text-slate-700 leading-relaxed">{project.description}</p>
            <p className="text-xs text-slate-500 leading-relaxed">
              This case study describes a concept demonstration. Metrics shown are illustrative
              and are not measured client results.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {project.deliverables.length > 0 && (
            <section className="bg-white rounded-2xl border border-brand-border p-6 sm:p-8 space-y-4 shadow-soft">
              <h2 className="text-xl font-bold text-brand-dark">Architecture and scope</h2>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {project.deliverables.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {project.tags.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Technology and disciplines</h2>
              <div className="flex flex-wrap gap-2">
                {project.tags.map((tag, idx) => (
                  <span key={idx} className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700">
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-sm font-bold shadow-soft transition-all"
            >
              <span>Build a Similar Solution</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/portfolio"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-300 text-brand-dark text-sm font-semibold hover:bg-slate-100 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Case Studies</span>
            </Link>
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-4">
          {project.stats.length > 0 && (
            <div className="bg-white rounded-2xl border border-brand-border p-6 space-y-4 shadow-soft">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Illustrative metrics</h2>
              <div className="space-y-3">
                {project.stats.map((stat, idx) => (
                  <div key={idx} className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                    <span className="text-xs text-slate-500">{stat.label}</span>
                    <span className="text-sm font-black text-brand-dark font-mono">{stat.value}</span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Concept values shown for demonstration. Not audited client results.
              </p>
            </div>
          )}

          <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-3">
            <h2 className="text-sm font-bold text-amber-400 uppercase tracking-wider">Discuss this work</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tell us the constraint you are working against and we will scope it against the
              closest reference build.
            </p>
            <Link href="/contact" className="inline-flex items-center gap-1.5 text-xs font-bold text-white hover:text-amber-400 transition-colors">
              <span>Start a conversation</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
