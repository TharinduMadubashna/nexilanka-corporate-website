/**
 * Universal Visual Customization System - Master Schema & Normalization Engine
 * Scope: Backgrounds, Overlays, Media Presentation Components & Responsive Layouts (Phase 2 & Phase 3)
 */

export const APPROVED_EXTERNAL_MEDIA_HOSTS = [
  'images.unsplash.com',
  'plus.unsplash.com',
  'cdn.pixabay.com',
  'pixabay.com',
  'images.pexels.com',
  'www.vecteezy.com',
  'vecteezy.com',
  'assets.vecteezy.com',
  'static.vecteezy.com',
  'commondatastorage.googleapis.com',
  'storage.googleapis.com',
] as const;

export interface BackgroundConfig {
  type: 'original' | 'image' | 'video' | 'color' | 'gradient';
  // Image Background Settings
  imageUrl?: string;
  imagePosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  imageSize?: 'cover' | 'contain' | 'auto';
  imageRepeat?: 'no-repeat' | 'repeat';
  imageAttachment?: 'scroll' | 'fixed'; // parallax effect
  
  // Video Background Settings
  videoUrl?: string; // MP4 / WebM direct URL or local /uploads/
  videoPosterUrl?: string; // Fallback poster image
  videoLoop?: boolean; // default true
  videoMuted?: boolean; // default true (mandatory for autoplay)
  videoAutoplay?: boolean; // default true
  videoPlaysInline?: boolean; // default true
  
  // Solid Color Settings
  colorHex?: string; // e.g. '#004B7A'
  
  // Gradient Settings
  gradientDirection?: 'to-r' | 'to-b' | 'to-br' | 'to-tr' | 'radial';
  gradientFrom?: string; // Hex color
  gradientVia?: string; // Optional Hex color
  gradientTo?: string; // Hex color
  gradientPreset?: 'corporate-blue' | 'cyber-dark' | 'midnight-navy' | 'sunrise-accent' | 'custom';
}

export interface OverlayConfig {
  enabled: boolean;
  type?: 'solid' | 'gradient';
  colorHex?: string;
  gradientFrom?: string;
  gradientTo?: string;
  opacity?: number; // 0 to 100
  blendMode?: 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten';
}

export interface MediaItem {
  url: string;
  alt?: string;
  caption?: string;
}

export interface MediaConfig {
  type: 'none' | 'image' | 'gallery' | 'slider' | 'video' | 'image_video_combo';
  // Single Image Settings
  imageUrl?: string;
  imageAlt?: string;
  imageCaption?: string;
  aspectRatio?: 'auto' | '16/9' | '4/3' | '1/1' | '21/9';
  roundedCorners?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

  // Gallery / Slider Settings
  galleryItems?: MediaItem[];
  sliderAutoplay?: boolean;
  sliderIntervalMs?: number; // 2000 to 10000ms, default 4000
  sliderShowDots?: boolean;
  sliderShowArrows?: boolean;

  // Video Showcase Settings
  videoUrl?: string; // Self-hosted /uploads/ or allowlisted external MP4/WebM
  videoPosterUrl?: string;
  videoAspectRatio?: '16/9' | '4/3' | '21/9';
  videoControls?: boolean;
  videoAutoplay?: boolean;
  videoLoop?: boolean;

  // Image + Video Combo
  comboSecondaryUrl?: string;
}

export type LayoutVariant =
  | 'existing'
  | 'content_left_media_right'
  | 'content_right_media_left'
  | 'content_above_media_below'
  | 'media_above_content_below'
  | 'media_background_content_overlay'
  | 'split_50_50'
  | 'split_60_40'
  | 'split_40_60'
  | 'card_grid'
  | 'full_width_banner'
  | 'compact_row';

export interface LayoutConfig {
  variant: LayoutVariant;
  verticalAlignment?: 'top' | 'center' | 'bottom';
  containerMaxWidth?: 'default' | 'narrow' | 'standard' | 'wide' | 'full';
  reverseOnMobile?: boolean;
}

export type MotionAnimation =
  | 'none'
  | 'fade_in'
  | 'slide_up'
  | 'slide_down'
  | 'slide_left'
  | 'slide_right'
  | 'zoom_in'
  | 'zoom_out'
  | 'reveal'
  | 'stagger_children';

export interface MotionConfig {
  animation: MotionAnimation;
  durationMs?: number; // 200 to 2000, default 600
  delayMs?: number; // 0 to 2000, default 0
  easing?: 'ease' | 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';
  trigger?: 'viewport' | 'load';
  once?: boolean;
}

export interface StylingConfig {
  paddingY?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  paddingX?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  theme?: 'default' | 'light' | 'dark' | 'custom';
  headingColorHex?: string;
  bodyColorHex?: string;
  borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  customClasses?: string;
}

export interface VisualCustomizationConfig {
  version: 1;
  background?: BackgroundConfig;
  overlay?: OverlayConfig;
  media?: MediaConfig;
  layout?: LayoutConfig;
  motion?: MotionConfig;
  styling?: StylingConfig;
}

// Backward compatibility alias for Phase 2 consumers
export type Phase2VisualConfig = VisualCustomizationConfig;

/**
 * Validates whether a media URL is permitted by origin / explicit host allowlist.
 */
export function isAllowedMediaUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed === '') return false;

  // Local / relative paths
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/images/') || trimmed.startsWith('/assets/')) {
    return true;
  }

  // Disallowed dangerous protocols
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    // Allow localhost / loopback for local dev testing
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return true;
    }

    // Must be https
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }

    // Explicit approved host check
    const hostname = parsed.hostname.toLowerCase();
    const isApproved = APPROVED_EXTERNAL_MEDIA_HOSTS.some(
      (approved) => hostname === approved || hostname.endsWith('.' + approved)
    );
    return isApproved;
  } catch {
    return false;
  }
}

/**
 * Validates a hexadecimal color string (#RGB, #RRGGBB, #RRGGBBAA).
 */
export function isValidHexColor(color: string | null | undefined): boolean {
  if (!color || typeof color !== 'string') return false;
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(color.trim());
}

/**
 * Sanitizes and allowlists custom utility class tokens.
 * Rejects arbitrary CSS, raw style tags, position-breaking tokens, and script injections.
 */
export function sanitizeCustomClasses(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '';
  const tokens = raw.trim().split(/\s+/).filter(Boolean);
  const safeTokens: string[] = [];

  const dangerousPatterns = [
    /^(fixed|absolute|sticky)$/i,
    /^z-/i,
    /^(top|left|right|bottom)-/i,
    /^-?m[trblxy]?-/i,
    /w-screen|h-screen/i,
    /[<>{};:'"\\()]/i,
    /javascript:|data:|expression|url/i,
  ];

  for (const token of tokens) {
    if (!/^[a-zA-Z0-9_\-:\/\[\]#\.]+$/.test(token)) continue;
    if (dangerousPatterns.some((p) => p.test(token))) continue;

    const isSafePrefix = [
      'border',
      'shadow',
      'rounded',
      'opacity',
      'tracking',
      'font',
      'backdrop-blur',
      'bg-',
      'text-',
      'ring-',
      'transition',
      'duration',
    ].some((prefix) => token.startsWith(prefix));

    if (isSafePrefix) {
      safeTokens.push(token);
    }
  }

  return safeTokens.join(' ');
}

/**
 * Creates the immutable default visual config that renders identical to original baseline.
 */
export function createDefaultVisualConfig(): VisualCustomizationConfig {
  return {
    version: 1,
    background: {
      type: 'original',
      imagePosition: 'center',
      imageSize: 'cover',
      imageRepeat: 'no-repeat',
      imageAttachment: 'scroll',
      videoLoop: true,
      videoMuted: true,
      videoAutoplay: true,
      videoPlaysInline: true,
      colorHex: '#004B7A',
      gradientDirection: 'to-br',
      gradientFrom: '#004B7A',
      gradientTo: '#0B132B',
      gradientPreset: 'corporate-blue',
    },
    overlay: {
      enabled: false,
      type: 'solid',
      colorHex: '#000000',
      opacity: 50,
      blendMode: 'normal',
    },
    media: {
      type: 'none',
      aspectRatio: '16/9',
      roundedCorners: 'xl',
      shadow: 'md',
      sliderAutoplay: true,
      sliderIntervalMs: 4000,
      sliderShowDots: true,
      sliderShowArrows: true,
      videoControls: true,
      videoAutoplay: false,
      videoLoop: false,
      videoAspectRatio: '16/9',
    },
    layout: {
      variant: 'existing',
      verticalAlignment: 'center',
      containerMaxWidth: 'default',
      reverseOnMobile: false,
    },
    motion: {
      animation: 'none',
      durationMs: 600,
      delayMs: 0,
      easing: 'ease',
      trigger: 'viewport',
      once: true,
    },
    styling: {
      paddingY: 'md',
      paddingX: 'md',
      theme: 'default',
      borderRadius: 'none',
      customClasses: '',
    },
  };
}

export const createDefaultPhase2Config = createDefaultVisualConfig;

/**
 * Parses and normalizes raw JSON or legacy string custom_styles values into a full VisualCustomizationConfig.
 */
export function parseVisualConfig(raw: string | null | undefined): VisualCustomizationConfig {
  const defaults = createDefaultVisualConfig();
  if (!raw || typeof raw !== 'string' || raw.trim() === '') {
    return defaults;
  }

  const trimmed = raw.trim();

  // Legacy string format (e.g., raw URL in database)
  if (!trimmed.startsWith('{')) {
    if (isAllowedMediaUrl(trimmed)) {
      return {
        ...defaults,
        background: {
          ...defaults.background!,
          type: 'image',
          imageUrl: trimmed,
        },
      };
    }
    return defaults;
  }

  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return defaults;
    }

    const config: VisualCustomizationConfig = {
      version: 1,
      background: {
        ...defaults.background,
        ...(parsed.background || {}),
      },
      overlay: {
        ...defaults.overlay,
        ...(parsed.overlay || {}),
      },
      media: {
        ...defaults.media,
        ...(parsed.media || {}),
      },
      layout: {
        ...defaults.layout,
        ...(parsed.layout || {}),
      },
      motion: {
        ...defaults.motion,
        ...(parsed.motion || {}),
      },
      styling: {
        ...defaults.styling,
        ...(parsed.styling || {}),
      },
    };

    // Sanitize background
    const bg = config.background!;
    if (!['original', 'image', 'video', 'color', 'gradient'].includes(bg.type)) {
      bg.type = 'original';
    }
    if (bg.type === 'image' && !isAllowedMediaUrl(bg.imageUrl)) {
      bg.imageUrl = undefined;
      bg.type = 'original';
    }
    if (bg.type === 'video') {
      if (!isAllowedMediaUrl(bg.videoUrl)) {
        bg.videoUrl = undefined;
        bg.type = 'original';
      }
      if (bg.videoPosterUrl && !isAllowedMediaUrl(bg.videoPosterUrl)) {
        bg.videoPosterUrl = undefined;
      }
      if (bg.videoAutoplay) bg.videoMuted = true;
    }
    if (bg.type === 'color' && !isValidHexColor(bg.colorHex)) {
      bg.colorHex = '#004B7A';
    }
    if (bg.type === 'gradient') {
      if (!isValidHexColor(bg.gradientFrom)) bg.gradientFrom = '#004B7A';
      if (!isValidHexColor(bg.gradientTo)) bg.gradientTo = '#0B132B';
      if (bg.gradientVia && !isValidHexColor(bg.gradientVia)) bg.gradientVia = undefined;
    }

    // Sanitize overlay
    const ov = config.overlay!;
    ov.enabled = Boolean(ov.enabled);
    if (!['solid', 'gradient'].includes(ov.type || '')) ov.type = 'solid';
    if (ov.colorHex && !isValidHexColor(ov.colorHex)) ov.colorHex = '#000000';
    if (ov.gradientFrom && !isValidHexColor(ov.gradientFrom)) ov.gradientFrom = '#000000';
    if (ov.gradientTo && !isValidHexColor(ov.gradientTo)) ov.gradientTo = '#004B7A';
    const opacityNum = Number(ov.opacity);
    ov.opacity = isNaN(opacityNum) ? 50 : Math.max(0, Math.min(100, opacityNum));
    const allowedBlends = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten'];
    if (!allowedBlends.includes(ov.blendMode || '')) ov.blendMode = 'normal';

    // Sanitize media
    const med = config.media!;
    const allowedMediaTypes = ['none', 'image', 'gallery', 'slider', 'video', 'image_video_combo'];
    if (!allowedMediaTypes.includes(med.type)) med.type = 'none';

    if (med.type === 'image' && (!med.imageUrl || !isAllowedMediaUrl(med.imageUrl))) {
      med.type = 'none';
      med.imageUrl = undefined;
    }

    if (med.sliderIntervalMs !== undefined) {
      const intervalNum = Number(med.sliderIntervalMs);
      med.sliderIntervalMs = isNaN(intervalNum) ? 4000 : Math.max(2000, Math.min(10000, intervalNum));
    }

    if (med.type === 'gallery' || med.type === 'slider') {
      if (Array.isArray(med.galleryItems)) {
        med.galleryItems = med.galleryItems.filter(
          (item) => item && typeof item.url === 'string' && isAllowedMediaUrl(item.url)
        );
        if (med.galleryItems.length === 0) med.type = 'none';
      } else {
        med.type = 'none';
        med.galleryItems = [];
      }
    }

    if (med.type === 'video') {
      if (!med.videoUrl || !isAllowedMediaUrl(med.videoUrl)) {
        med.type = 'none';
        med.videoUrl = undefined;
      }
      if (med.videoPosterUrl && !isAllowedMediaUrl(med.videoPosterUrl)) {
        med.videoPosterUrl = undefined;
      }
    }

    if (med.type === 'image_video_combo') {
      if (med.imageUrl && !isAllowedMediaUrl(med.imageUrl)) {
        med.imageUrl = undefined;
      }
      if (med.comboSecondaryUrl && !isAllowedMediaUrl(med.comboSecondaryUrl)) {
        med.comboSecondaryUrl = undefined;
      }
      if (!med.imageUrl && !med.comboSecondaryUrl) {
        med.type = 'none';
      }
    }

    // Sanitize layout
    const lay = config.layout!;
    const allowedLayouts: LayoutVariant[] = [
      'existing',
      'content_left_media_right',
      'content_right_media_left',
      'content_above_media_below',
      'media_above_content_below',
      'media_background_content_overlay',
      'split_50_50',
      'split_60_40',
      'split_40_60',
      'card_grid',
      'full_width_banner',
      'compact_row',
    ];
    if (!allowedLayouts.includes(lay.variant)) lay.variant = 'existing';

    // Sanitize motion
    const mot = config.motion!;
    const allowedAnimations: MotionAnimation[] = [
      'none',
      'fade_in',
      'slide_up',
      'slide_down',
      'slide_left',
      'slide_right',
      'zoom_in',
      'zoom_out',
      'reveal',
      'stagger_children',
    ];
    if (!allowedAnimations.includes(mot.animation)) {
      mot.animation = 'none';
    }
    const durNum = Number(mot.durationMs);
    mot.durationMs = isNaN(durNum) ? 600 : Math.max(200, Math.min(2000, Math.round(durNum)));
    const delNum = Number(mot.delayMs);
    mot.delayMs = isNaN(delNum) ? 0 : Math.max(0, Math.min(2000, Math.round(delNum)));
    const allowedEasings = ['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out'];
    if (!allowedEasings.includes(mot.easing || '')) {
      mot.easing = 'ease';
    }
    const allowedTriggers = ['viewport', 'load'];
    if (!allowedTriggers.includes(mot.trigger || '')) {
      mot.trigger = 'viewport';
    }
    mot.once = mot.once !== undefined ? Boolean(mot.once) : true;

    // Sanitize styling
    const sty = config.styling!;
    const allowedPadding = ['none', 'sm', 'md', 'lg', 'xl'];
    if (!allowedPadding.includes(sty.paddingY || '')) sty.paddingY = 'md';
    if (!allowedPadding.includes(sty.paddingX || '')) sty.paddingX = 'md';
    const allowedThemes = ['default', 'light', 'dark', 'custom'];
    if (!allowedThemes.includes(sty.theme || '')) sty.theme = 'default';
    if (sty.headingColorHex && !isValidHexColor(sty.headingColorHex)) {
      sty.headingColorHex = undefined;
    }
    if (sty.bodyColorHex && !isValidHexColor(sty.bodyColorHex)) {
      sty.bodyColorHex = undefined;
    }
    const allowedRadius = ['none', 'sm', 'md', 'lg', 'xl', '2xl'];
    if (!allowedRadius.includes(sty.borderRadius || '')) sty.borderRadius = 'none';
    sty.customClasses = sanitizeCustomClasses(sty.customClasses);

    return config;
  } catch {
    return defaults;
  }
}

export const parsePhase2VisualConfig = parseVisualConfig;

/**
 * Validates and serializes a full VisualCustomizationConfig into a JSON string for SQLite storage.
 */
export function serializeVisualConfig(config: VisualCustomizationConfig): string {
  const isDefaultBg = config.background?.type === 'original';
  const isDefaultOv = !config.overlay?.enabled;
  const isDefaultMed = !config.media || config.media.type === 'none';
  const isDefaultLay = !config.layout || config.layout.variant === 'existing';
  const isDefaultMot = !config.motion || config.motion.animation === 'none';
  const isDefaultSty =
    !config.styling ||
    ((config.styling.theme === 'default' || !config.styling.theme) &&
      !config.styling.headingColorHex &&
      !config.styling.bodyColorHex &&
      (!config.styling.borderRadius || config.styling.borderRadius === 'none') &&
      (!config.styling.customClasses || config.styling.customClasses.trim() === '') &&
      (config.styling.paddingY === 'md' || !config.styling.paddingY) &&
      (config.styling.paddingX === 'md' || !config.styling.paddingX));

  // If all aspects are default, store minimal default JSON to keep database clean
  if (isDefaultBg && isDefaultOv && isDefaultMed && isDefaultLay && isDefaultMot && isDefaultSty) {
    return JSON.stringify({
      version: 1,
      background: { type: 'original' },
      overlay: { enabled: false },
      media: { type: 'none' },
      layout: { variant: 'existing' },
      motion: { animation: 'none' },
      styling: { theme: 'default' },
    });
  }
  return JSON.stringify(config);
}

export const serializePhase2VisualConfig = serializeVisualConfig;
