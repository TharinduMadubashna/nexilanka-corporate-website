"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Calendar, User, Clock, ArrowRight, BookOpen, Search, Tag, X } from "lucide-react";
import { DemoBadge } from "@/components/DemoBadge";
import { PublicSectionContent, PublicArticle } from "@/lib/cms/public";
import { VisualBackgroundLayer } from "@/components/cms/VisualBackgroundLayer";
import { SectionVisualWrapper } from "@/components/cms/SectionVisualWrapper";

export function InsightsClientView({
  initialSections = [],
  initialArticles = [],
  isPreview = false,
}: {
  initialSections?: PublicSectionContent[];
  initialArticles?: PublicArticle[];
  isPreview?: boolean;
}) {
  const insightsHero = initialSections.find((s) => s.sectionKey === "insights_hero");
  const insightsFeatured = initialSections.find((s) => s.sectionKey === "insights_featured");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Derive available categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    initialArticles.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return ["All", ...Array.from(set)];
  }, [initialArticles]);

  // Filtered articles
  const filteredArticles = useMemo(() => {
    return initialArticles.filter((art) => {
      const matchesCategory =
        selectedCategory === "All" || art.category.toLowerCase() === selectedCategory.toLowerCase();

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.excerpt.toLowerCase().includes(q) ||
        art.authorName.toLowerCase().includes(q) ||
        art.tags.some((t) => t.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [initialArticles, selectedCategory, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Header (insights_hero) */}
      {insightsHero?.isVisible !== false && (
        <div className="relative overflow-hidden text-center space-y-4 max-w-3xl mx-auto">
          <VisualBackgroundLayer customStyles={insightsHero?.customStyles} />
          <SectionVisualWrapper customStyles={insightsHero?.customStyles}>
            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-center gap-2">
                <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                  {insightsHero?.badgeText || "Insights & Articles"}
                </span>
                <DemoBadge label="EDUCATIONAL CONTENT" />
                {isPreview && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                    PREVIEW MODE
                  </span>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark">
                {insightsHero?.heading || "Technology Perspectives & Digital Strategy"}
              </h1>
              <p className="text-slate-600 text-base leading-relaxed">
                {insightsHero?.subheading ||
                  "Read articles and insights curated by the engineering and strategy teams at Nexilanka International."}
              </p>
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* Search & Category Filter Controls */}
      <div className="bg-white rounded-2xl border border-brand-border p-6 shadow-soft space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          {/* Search Input */}
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles by title, tags, or topic..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue text-slate-800"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-start md:justify-end">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                    isSelected
                      ? "bg-brand-blue text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Count & Active Filters Indicator */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{filteredArticles.length}</strong> of{" "}
            {initialArticles.length} articles
          </span>
          {(searchQuery || selectedCategory !== "All") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
              }}
              className="text-brand-blue hover:underline font-medium"
            >
              Reset all filters
            </button>
          )}
        </div>
      </div>

      {/* Articles Section (insights_featured) */}
      {insightsFeatured?.isVisible !== false && (
        <div className="relative overflow-hidden space-y-8">
          <VisualBackgroundLayer customStyles={insightsFeatured?.customStyles} />
          <SectionVisualWrapper customStyles={insightsFeatured?.customStyles}>
            <div className="relative z-10 space-y-8">
              {insightsFeatured?.heading && (
                <div className="text-center space-y-2">
                  {insightsFeatured.badgeText && (
                    <span className="text-xs font-bold text-brand-orange uppercase tracking-wider">
                      {insightsFeatured.badgeText}
                    </span>
                  )}
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark">
                    {insightsFeatured.heading}
                  </h2>
                  {insightsFeatured.subheading && (
                    <p className="text-slate-600 text-sm max-w-2xl mx-auto">
                      {insightsFeatured.subheading}
                    </p>
                  )}
                </div>
              )}

              {filteredArticles.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300 p-8 space-y-3">
                  <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
                  <h3 className="text-base font-bold text-slate-700">No articles found</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    No articles match your current search query or category filter. Try clearing your filters or searching for a different keyword.
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("All");
                    }}
                    className="mt-2 px-4 py-2 bg-brand-blue text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {filteredArticles.map((art) => (
                    <article
                      key={art.id}
                      className="bg-white rounded-2xl border border-brand-border overflow-hidden shadow-soft hover:shadow-card hover:border-blue-200 transition-all duration-200 flex flex-col justify-between group"
                    >
                      {/* Editorial Featured Cover Image */}
                      {art.featuredImage ? (
                        <Link href={`/insights/${art.slug}`} className="block relative aspect-[16/9] w-full overflow-hidden bg-slate-900 border-b border-slate-100">
                          <img
                            src={art.featuredImage}
                            alt={art.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            loading="lazy"
                          />
                        </Link>
                      ) : null}

                      <div className="p-8 space-y-4 flex-1 flex flex-col justify-between">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span className="px-3 py-1 rounded-full bg-blue-50 text-brand-blue font-semibold border border-blue-100">
                              {art.category}
                            </span>
                            <div className="flex items-center gap-3">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                <span>
                                  {art.publishedAt
                                    ? new Date(art.publishedAt).toLocaleDateString("en-US", {
                                        month: "short",
                                        year: "numeric",
                                      })
                                    : "Nov 2026"}
                                </span>
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                <span>{art.readTime}</span>
                              </span>
                            </div>
                          </div>

                          <Link href={`/insights/${art.slug}`}>
                            <h2 className="text-xl font-bold text-brand-dark leading-snug group-hover:text-brand-blue transition-colors cursor-pointer">
                              {art.title}
                            </h2>
                          </Link>

                          <p className="text-sm text-slate-600 leading-relaxed">
                            {art.excerpt}
                          </p>

                          {/* Tags */}
                          {art.tags && art.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {art.tags.map((tag, tIdx) => (
                                <span
                                  key={tIdx}
                                  onClick={() => setSearchQuery(tag)}
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-medium cursor-pointer transition-colors"
                                >
                                  <Tag className="w-2.5 h-2.5 text-slate-400" />
                                  <span>{tag}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="pt-6 border-t border-slate-100 flex items-center justify-between mt-6">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <span>{art.authorName}</span>
                          </div>
                          <Link
                            href={`/insights/${art.slug}`}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-orange hover:text-brand-orangeHover transition-colors"
                          >
                            <span>Read Full Article</span>
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </SectionVisualWrapper>
        </div>
      )}

      {/* Newsletter Signup (Demo Staging) */}
      <div className="bg-gradient-to-r from-brand-dark to-slate-900 text-white rounded-2xl p-8 sm:p-12 text-center max-w-3xl mx-auto space-y-6 shadow-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-semibold">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Stay Updated</span>
        </div>
        <h3 className="text-2xl font-bold">Subscribe to Nexilanka Technology Briefings</h3>
        <p className="text-slate-300 text-sm max-w-md mx-auto">
          Get notified when our engineering team publishes new whitepapers and digital transformation guides.
        </p>
        <form className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto" onSubmit={(e) => e.preventDefault()}>
          <input
            type="email"
            placeholder="Enter your work email..."
            className="flex-grow px-4 py-3 rounded-lg text-brand-dark text-sm focus:outline-none"
            required
          />
          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-brand-orange hover:bg-brand-orangeHover text-white font-semibold text-sm shadow-md transition-all shrink-0"
          >
            Subscribe (Demo)
          </button>
        </form>
      </div>
    </div>
  );
}
