import { sqlite } from '../db/client';
export { getPublishedSettings } from './settings';

export interface PublicSectionContent {
  id: number;
  sectionKey: string;
  heading: string;
  subheading: string | null;
  badgeText: string | null;
  contentBody: string | null;
  primaryCtaLabel: string | null;
  primaryCtaUrl: string | null;
  secondaryCtaLabel: string | null;
  secondaryCtaUrl: string | null;
  customStyles: string | null;
  displayOrder: number;
  isVisible: boolean;
  isPreview: boolean;
}

export interface PublicPageMetadata {
  id: number;
  slug: string;
  title: string;
  metaTitle: string | null;
  metaDescription: string | null;
  isPreview: boolean;
}

/**
 * Retrieves public or preview metadata for a page.
 * Public requests query strictly published columns.
 */
export function getPageMetadata(slug: string, isPreview: boolean = false): PublicPageMetadata | null {
  const normalizedSlug = slug.startsWith('/') ? slug : `/${slug}`;
  const row = sqlite.prepare('SELECT * FROM pages WHERE slug = ?').get(normalizedSlug) as any;
  if (!row) return null;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    metaTitle: isPreview ? (row.draft_meta_title || row.published_meta_title) : row.published_meta_title,
    metaDescription: isPreview ? (row.draft_meta_description || row.published_meta_description) : row.published_meta_description,
    isPreview,
  };
}

/**
 * Retrieves sections for a page.
 * Public requests strictly query published columns and visible items.
 * Preview requests query draft columns.
 */
export function getPageSections(slug: string, isPreview: boolean = false): PublicSectionContent[] {
  const normalizedSlug = slug.startsWith('/') ? slug : `/${slug}`;
  const page = sqlite.prepare('SELECT id FROM pages WHERE slug = ?').get(normalizedSlug) as { id: number } | undefined;
  if (!page) return [];

  if (isPreview) {
    const rows = sqlite.prepare(`
      SELECT 
        id,
        section_key,
        draft_heading as heading,
        draft_subheading as subheading,
        draft_badge_text as badge_text,
        draft_content_body as content_body,
        draft_primary_cta_label as primary_cta_label,
        draft_primary_cta_url as primary_cta_url,
        draft_secondary_cta_label as secondary_cta_label,
        draft_secondary_cta_url as secondary_cta_url,
        draft_custom_styles as custom_styles,
        draft_display_order as display_order,
        draft_is_visible as is_visible
      FROM page_sections
      WHERE page_id = ?
      ORDER BY draft_display_order ASC
    `).all(page.id) as any[];

    return rows.map((r) => ({
      id: r.id,
      sectionKey: r.section_key,
      heading: r.heading,
      subheading: r.subheading,
      badgeText: r.badge_text,
      contentBody: r.content_body,
      primaryCtaLabel: r.primary_cta_label,
      primaryCtaUrl: r.primary_cta_url,
      secondaryCtaLabel: r.secondary_cta_label,
      secondaryCtaUrl: r.secondary_cta_url,
      customStyles: r.custom_styles,
      displayOrder: r.display_order,
      isVisible: r.is_visible === 1,
      isPreview: true,
    }));
  }

  // Strictly PUBLISHED isolation
  const rows = sqlite.prepare(`
    SELECT 
      id,
      section_key,
      published_heading as heading,
      published_subheading as subheading,
      published_badge_text as badge_text,
      published_content_body as content_body,
      published_primary_cta_label as primary_cta_label,
      published_primary_cta_url as primary_cta_url,
      published_secondary_cta_label as secondary_cta_label,
      published_secondary_cta_url as secondary_cta_url,
      published_custom_styles as custom_styles,
      published_display_order as display_order,
      published_is_visible as is_visible
    FROM page_sections
    WHERE page_id = ?
    ORDER BY published_display_order ASC
  `).all(page.id) as any[];

  return rows.map((r) => ({
    id: r.id,
    sectionKey: r.section_key,
    heading: r.heading,
    subheading: r.subheading,
    badgeText: r.badge_text,
    contentBody: r.content_body,
    primaryCtaLabel: r.primary_cta_label,
    primaryCtaUrl: r.primary_cta_url,
    secondaryCtaLabel: r.secondary_cta_label,
    secondaryCtaUrl: r.secondary_cta_url,
    customStyles: r.custom_styles,
    displayOrder: r.display_order,
    isVisible: r.is_visible === 1,
    isPreview: false,
  }));
}

export interface PublicPricingPackage {
  id: number;
  serviceId: number;
  name: string;
  price: string;
  cadence?: string;
  badge?: string;
  popular: boolean;
  desc: string;
  features: string[];
  displayOrder: number;
  isVisible: boolean;
  isDemoPricing: boolean;
}

export interface PublicService {
  dbId: number;
  id: string; // matches service_code for front-end anchor & tab compatibility
  serviceCode: string;
  iconName: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  subServices: string[];
  features: string[];
  displayOrder: number;
  isVisible: boolean;
  packages: PublicPricingPackage[];
}

/**
 * Retrieves public services and their associated pricing packages.
 * Strictly enforces published vs preview data isolation.
 */
export function getPublicServices(isPreview: boolean = false): PublicService[] {
  let servicesRows: any[];

  if (isPreview) {
    servicesRows = sqlite.prepare(`
      SELECT 
        id, service_code, icon_name,
        draft_title as title,
        draft_short_title as short_title,
        draft_tagline as tagline,
        draft_description as description,
        draft_sub_services as sub_services,
        draft_features as features,
        draft_display_order as display_order,
        draft_is_visible as is_visible
      FROM services
      ORDER BY draft_display_order ASC, id ASC
    `).all();
  } else {
    servicesRows = sqlite.prepare(`
      SELECT 
        id, service_code, icon_name,
        published_title as title,
        published_short_title as short_title,
        published_tagline as tagline,
        published_description as description,
        published_sub_services as sub_services,
        published_features as features,
        published_display_order as display_order,
        published_is_visible as is_visible
      FROM services
      WHERE published_is_visible = 1
      ORDER BY published_display_order ASC, id ASC
    `).all();
  }

  let pricingRows: any[];

  if (isPreview) {
    pricingRows = sqlite.prepare(`
      SELECT 
        id, service_id,
        draft_package_name as name,
        draft_price_display as price,
        draft_cadence_label as cadence,
        draft_badge_label as badge,
        draft_is_popular as is_popular,
        draft_description as desc,
        draft_features as features,
        draft_display_order as display_order,
        draft_is_visible as is_visible,
        is_demo_pricing
      FROM pricing_packages
      ORDER BY draft_display_order ASC, id ASC
    `).all();
  } else {
    pricingRows = sqlite.prepare(`
      SELECT 
        id, service_id,
        published_package_name as name,
        published_price_display as price,
        published_cadence_label as cadence,
        published_badge_label as badge,
        published_is_popular as is_popular,
        published_description as desc,
        published_features as features,
        published_display_order as display_order,
        published_is_visible as is_visible,
        is_demo_pricing
      FROM pricing_packages
      WHERE published_is_visible = 1
      ORDER BY published_display_order ASC, id ASC
    `).all();
  }

  // Group packages by service_id
  const packagesByService = new Map<number, PublicPricingPackage[]>();
  for (const p of pricingRows) {
    let parsedFeatures: string[] = [];
    try {
      parsedFeatures = JSON.parse(p.features || '[]');
    } catch {
      parsedFeatures = [];
    }

    const pkg: PublicPricingPackage = {
      id: p.id,
      serviceId: p.service_id,
      name: p.name,
      price: p.price,
      cadence: p.cadence || undefined,
      badge: p.badge || undefined,
      popular: p.is_popular === 1,
      desc: p.desc,
      features: parsedFeatures,
      displayOrder: p.display_order,
      isVisible: p.is_visible === 1,
      isDemoPricing: p.is_demo_pricing === 1,
    };

    if (!packagesByService.has(p.service_id)) {
      packagesByService.set(p.service_id, []);
    }
    packagesByService.get(p.service_id)!.push(pkg);
  }

  return servicesRows.map((s) => {
    let parsedSubServices: string[] = [];
    let parsedFeatures: string[] = [];
    try {
      parsedSubServices = JSON.parse(s.sub_services || '[]');
    } catch {
      parsedSubServices = [];
    }
    try {
      parsedFeatures = JSON.parse(s.features || '[]');
    } catch {
      parsedFeatures = [];
    }

    return {
      dbId: s.id,
      id: s.service_code,
      serviceCode: s.service_code,
      iconName: s.icon_name,
      title: s.title,
      shortTitle: s.short_title,
      tagline: s.tagline,
      description: s.description,
      subServices: parsedSubServices,
      features: parsedFeatures,
      displayOrder: s.display_order,
      isVisible: s.is_visible === 1,
      packages: packagesByService.get(s.id) || [],
    };
  });
}

export interface PublicPortfolioProject {
  dbId: number;
  id: string; // project_code for compatibility with UI components
  projectCode: string;
  category: string;
  serviceId: string; // service_code for filtering
  serviceCode: string;
  accentColor: string;
  mockupPreset: string;
  title: string;
  tagline: string;
  description: string;
  badge: string;
  badgeLabel: string;
  tags: string[];
  deliverables: string[];
  stats: Array<{ label: string; value: string }>;
  displayOrder: number;
  isVisible: boolean;
  isPreview?: boolean;
}

/**
 * Returns all published portfolio projects for public website.
 * If isPreview is true, loads draft content.
 */
export function getPublicPortfolioProjects(isPreview: boolean = false): PublicPortfolioProject[] {
  let rows: any[];

  if (isPreview) {
    rows = sqlite.prepare(`
      SELECT 
        id as db_id,
        project_code,
        category,
        service_code,
        accent_color,
        mockup_preset,
        draft_title as title,
        draft_tagline as tagline,
        draft_description as description,
        draft_badge_label as badge_label,
        draft_tags as tags,
        draft_deliverables as deliverables,
        draft_stats as stats,
        draft_display_order as display_order,
        draft_is_visible as is_visible
      FROM portfolio_projects
      ORDER BY draft_display_order ASC, id ASC
    `).all();
  } else {
    rows = sqlite.prepare(`
      SELECT 
        id as db_id,
        project_code,
        category,
        service_code,
        accent_color,
        mockup_preset,
        published_title as title,
        published_tagline as tagline,
        published_description as description,
        published_badge_label as badge_label,
        published_tags as tags,
        published_deliverables as deliverables,
        published_stats as stats,
        published_display_order as display_order,
        published_is_visible as is_visible
      FROM portfolio_projects
      WHERE published_is_visible = 1
      ORDER BY published_display_order ASC, id ASC
    `).all();
  }

  return rows.map((r) => {
    let tags: string[] = [];
    let deliverables: string[] = [];
    let stats: Array<{ label: string; value: string }> = [];

    try {
      tags = JSON.parse(r.tags || '[]');
    } catch {
      tags = [];
    }
    try {
      deliverables = JSON.parse(r.deliverables || '[]');
    } catch {
      deliverables = [];
    }
    try {
      stats = JSON.parse(r.stats || '[]');
    } catch {
      stats = [];
    }

    return {
      dbId: r.db_id,
      id: r.project_code,
      projectCode: r.project_code,
      category: r.category,
      serviceId: r.service_code,
      serviceCode: r.service_code,
      accentColor: r.accent_color,
      mockupPreset: r.mockup_preset,
      title: r.title,
      tagline: r.tagline,
      description: r.description,
      badge: r.badge_label,
      badgeLabel: r.badge_label,
      tags,
      deliverables,
      stats,
      displayOrder: r.display_order,
      isVisible: r.is_visible === 1,
      isPreview,
    };
  });
}

export interface PublicProduct {
  dbId: number;
  id: string; // product_code
  productCode: string;
  category: string;
  externalStoreUrl: string;
  isSubsidiaryFlagship: boolean;
  title: string;
  tagline: string;
  description: string;
  pricingNote: string | null;
  displayOrder: number;
  isVisible: boolean;
  isPreview?: boolean;
}

/**
 * Returns all published products for public website.
 * If isPreview is true, loads draft content.
 */
export function getPublicProducts(isPreview: boolean = false): PublicProduct[] {
  let rows: any[];

  if (isPreview) {
    rows = sqlite.prepare(`
      SELECT 
        id as db_id,
        product_code,
        category,
        external_store_url,
        is_subsidiary_flagship,
        draft_title as title,
        draft_tagline as tagline,
        draft_description as description,
        draft_pricing_note as pricing_note,
        draft_display_order as display_order,
        draft_is_visible as is_visible
      FROM products
      ORDER BY draft_display_order ASC, id ASC
    `).all();
  } else {
    rows = sqlite.prepare(`
      SELECT 
        id as db_id,
        product_code,
        category,
        external_store_url,
        is_subsidiary_flagship,
        published_title as title,
        published_tagline as tagline,
        published_description as description,
        published_pricing_note as pricing_note,
        published_display_order as display_order,
        published_is_visible as is_visible
      FROM products
      WHERE published_is_visible = 1
      ORDER BY published_display_order ASC, id ASC
    `).all();
  }

  return rows.map((r) => ({
    dbId: r.db_id,
    id: r.product_code,
    productCode: r.product_code,
    category: r.category,
    externalStoreUrl: r.external_store_url,
    isSubsidiaryFlagship: r.is_subsidiary_flagship === 1,
    title: r.title,
    tagline: r.tagline,
    description: r.description,
    pricingNote: r.pricing_note,
    displayOrder: r.display_order,
    isVisible: r.is_visible === 1,
    isPreview,
  }));
}

export interface PublicArticle {
  dbId: number;
  id: string; // slug
  slug: string;
  category: string;
  readTime: string;
  authorName: string;
  title: string;
  excerpt: string;
  contentMarkdown: string;
  tags: string[];
  featuredImage: string;
  metaTitle: string;
  metaDescription: string;
  publishedAt: string | null;
  isVisible: boolean;
  isPreview?: boolean;
}

/**
 * Returns all published articles for public website.
 * If isPreview is true, loads draft content.
 */
export function getPublicArticles(isPreview: boolean = false): PublicArticle[] {
  let rows: any[];

  if (isPreview) {
    rows = sqlite.prepare(`
      SELECT 
        id as db_id,
        slug,
        category,
        read_time,
        author_name,
        draft_title as title,
        draft_excerpt as excerpt,
        draft_content_markdown as content_markdown,
        draft_tags as tags,
        draft_featured_image as featured_image,
        draft_meta_title as meta_title,
        draft_meta_description as meta_description,
        published_at,
        draft_is_visible as is_visible
      FROM articles
      ORDER BY id DESC
    `).all();
  } else {
    rows = sqlite.prepare(`
      SELECT 
        id as db_id,
        slug,
        category,
        read_time,
        author_name,
        published_title as title,
        published_excerpt as excerpt,
        published_content_markdown as content_markdown,
        published_tags as tags,
        published_featured_image as featured_image,
        published_meta_title as meta_title,
        published_meta_description as meta_description,
        published_at,
        published_is_visible as is_visible
      FROM articles
      WHERE published_is_visible = 1
      ORDER BY id DESC
    `).all();
  }

  return rows.map((r) => {
    let tags: string[] = [];
    try {
      tags = JSON.parse(r.tags || '[]');
      if (!Array.isArray(tags)) tags = [];
    } catch {
      tags = [];
    }

    return {
      dbId: r.db_id,
      id: r.slug,
      slug: r.slug,
      category: r.category,
      readTime: r.read_time || '5 min read',
      authorName: r.author_name || 'Nexilanka Engineering Desk',
      title: r.title,
      excerpt: r.excerpt,
      contentMarkdown: r.content_markdown,
      tags,
      featuredImage: r.featured_image || '',
      metaTitle: r.meta_title || `${r.title} | Nexilanka Insights`,
      metaDescription: r.meta_description || r.excerpt,
      publishedAt: r.published_at,
      isVisible: r.is_visible === 1,
      isPreview,
    };
  });
}

/**
 * Returns a single published article by slug for public website / detail view.
 * If isPreview is true, loads draft content.
 */
export function getPublicArticleBySlug(slug: string, isPreview: boolean = false): PublicArticle | null {
  let row: any;

  if (isPreview) {
    row = sqlite.prepare(`
      SELECT 
        id as db_id,
        slug,
        category,
        read_time,
        author_name,
        draft_title as title,
        draft_excerpt as excerpt,
        draft_content_markdown as content_markdown,
        draft_tags as tags,
        draft_featured_image as featured_image,
        draft_meta_title as meta_title,
        draft_meta_description as meta_description,
        published_at,
        draft_is_visible as is_visible
      FROM articles
      WHERE slug = ?
    `).get(slug);
  } else {
    row = sqlite.prepare(`
      SELECT 
        id as db_id,
        slug,
        category,
        read_time,
        author_name,
        published_title as title,
        published_excerpt as excerpt,
        published_content_markdown as content_markdown,
        published_tags as tags,
        published_featured_image as featured_image,
        published_meta_title as meta_title,
        published_meta_description as meta_description,
        published_at,
        published_is_visible as is_visible
      FROM articles
      WHERE slug = ? AND published_is_visible = 1
    `).get(slug);
  }

  if (!row) return null;

  let tags: string[] = [];
  try {
    tags = JSON.parse(row.tags || '[]');
    if (!Array.isArray(tags)) tags = [];
  } catch {
    tags = [];
  }

  return {
    dbId: row.db_id,
    id: row.slug,
    slug: row.slug,
    category: row.category,
    readTime: row.read_time || '5 min read',
    authorName: row.author_name || 'Nexilanka Engineering Desk',
    title: row.title,
    excerpt: row.excerpt,
    contentMarkdown: row.content_markdown,
    tags,
    featuredImage: row.featured_image || '',
    metaTitle: row.meta_title || `${row.title} | Nexilanka Insights`,
    metaDescription: row.meta_description || row.excerpt,
    publishedAt: row.published_at,
    isVisible: row.is_visible === 1,
    isPreview,
  };
}



