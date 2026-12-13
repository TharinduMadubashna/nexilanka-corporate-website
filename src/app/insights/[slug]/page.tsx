import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Calendar, User, Clock, ArrowLeft, Tag, Share2, BookOpen, ChevronRight } from "lucide-react";
import { DemoBadge } from "@/components/DemoBadge";
import { getPublicArticleBySlug } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { MarkdownArticleRenderer } from "@/components/MarkdownArticleRenderer";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const article = getPublicArticleBySlug(slug, isPreview);

  if (!article) {
    return {
      title: "Article Not Found — Nexilanka International",
      description: "The requested article could not be found.",
    };
  }

  return {
    title: article.metaTitle || `${article.title} — Nexilanka Insights`,
    description: article.metaDescription || article.excerpt,
    openGraph: {
      title: article.metaTitle || article.title,
      description: article.metaDescription || article.excerpt,
      type: "article",
      authors: [article.authorName],
    },
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const article = getPublicArticleBySlug(slug, isPreview);

  if (!article) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
          <Link href="/" className="hover:text-brand-blue transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link href="/insights" className="hover:text-brand-blue transition-colors">
            Insights
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium truncate max-w-xs sm:max-w-md">
            {article.title}
          </span>
        </nav>

        {/* Back Link */}
        <div>
          <Link
            href="/insights"
            className="inline-flex items-center gap-2 text-xs font-semibold text-brand-blue hover:text-brand-ocean transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Articles</span>
          </Link>
        </div>

        {/* Main Article Container */}
        <article className="bg-white rounded-2xl border border-brand-border p-6 sm:p-10 shadow-soft space-y-8">
          {/* Article Header & Meta */}
          <header className="space-y-4 border-b border-slate-100 pb-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full bg-blue-50 text-brand-blue text-xs font-bold border border-blue-100">
                {article.category}
              </span>
              <DemoBadge label="EDUCATIONAL CONTENT" />
              {isPreview && (
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                  PREVIEW DRAFT
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-brand-dark leading-tight tracking-tight">
              {article.title}
            </h1>

            {/* Featured Editorial Cover Banner */}
            {article.featuredImage ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-200 shadow-sm">
                <img
                  src={article.featuredImage}
                  alt={article.title}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
              {article.excerpt}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 text-xs text-slate-500 border-t border-slate-100">
              <div className="flex items-center gap-4 flex-wrap">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <User className="w-4 h-4 text-brand-blue" />
                  <span>{article.authorName}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  <span>
                    {article.publishedAt
                      ? new Date(article.publishedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "Nov 2026"}
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span>{article.readTime}</span>
                </span>
              </div>
            </div>
          </header>

          {/* Article Body Content */}
          <div className="text-slate-800 text-base leading-relaxed">
            <MarkdownArticleRenderer content={article.contentMarkdown} />
          </div>

          {/* Tags */}
          {article.tags && article.tags.length > 0 && (
            <footer className="pt-6 border-t border-slate-100 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Tag className="w-3.5 h-3.5 text-slate-400" />
                <span>Related Topics:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {article.tags.map((tag, idx) => (
                  <Link
                    key={idx}
                    href={`/insights?q=${encodeURIComponent(tag)}`}
                    className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            </footer>
          )}

          {/* Author Bio Box */}
          <div className="bg-slate-50 rounded-xl p-6 border border-slate-200 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="w-12 h-12 rounded-full bg-brand-blue text-white flex items-center justify-center font-bold text-lg shrink-0">
              NL
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-brand-dark">{article.authorName}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Insights, architecture analysis, and technology best practices curated by the engineering team at Nexilanka International (Pvt) Ltd.
              </p>
            </div>
          </div>
        </article>

        {/* Bottom CTA / Return */}
        <div className="flex items-center justify-between py-4">
          <Link
            href="/insights"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Insights Directory</span>
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue text-white text-xs font-semibold hover:bg-blue-700 transition-colors shadow-sm"
          >
            <span>Discuss a Project</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
