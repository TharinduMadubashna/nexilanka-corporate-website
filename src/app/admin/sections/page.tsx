'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Layers,
  Edit3,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertTriangle,
  History,
  RotateCcw,
  Save,
  Send,
  X,
  Search,
  Eye,
  ShieldCheck,
  RefreshCw,
  FileText,
  Check,
  Filter,
  Sparkles,
  ImageIcon,
  Video,
  Palette,
  Sliders,
  Layout,
  Grid,
  Plus,
  Trash2,
  PlaySquare,
  Zap,
  Paintbrush,
} from 'lucide-react';
import { MediaPickerModal } from '@/components/MediaPickerModal';
import {
  VisualCustomizationConfig,
  MediaItem,
  LayoutVariant,
  MotionAnimation,
  MotionConfig,
  StylingConfig,
  parseVisualConfig,
  serializeVisualConfig,
  sanitizeCustomClasses,
  isAllowedMediaUrl,
  APPROVED_EXTERNAL_MEDIA_HOSTS,
} from '@/lib/cms/visualConfig';
import { VisualBackgroundLayer } from '@/components/cms/VisualBackgroundLayer';
import { SectionMediaRenderer } from '@/components/cms/SectionMediaRenderer';

interface SectionItem {
  id: number;
  page_id: number;
  section_key: string;
  published_badge_text: string | null;
  published_heading: string;
  published_subheading: string | null;
  published_content_body: string | null;
  published_primary_cta_label: string | null;
  published_primary_cta_url: string | null;
  published_secondary_cta_label: string | null;
  published_secondary_cta_url: string | null;
  published_custom_styles: string | null;
  published_display_order: number;
  published_is_visible: number;
  draft_badge_text: string | null;
  draft_heading: string;
  draft_subheading: string | null;
  draft_content_body: string | null;
  draft_primary_cta_label: string | null;
  draft_primary_cta_url: string | null;
  draft_secondary_cta_label: string | null;
  draft_secondary_cta_url: string | null;
  draft_custom_styles: string | null;
  draft_display_order: number;
  draft_is_visible: number;
  has_unpublished_changes: number;
  concurrency_token: string;
  last_published_at: string | null;
  page_slug: string;
  page_title: string;
}

interface RevisionItem {
  id: number;
  version_number: number;
  reason: string;
  created_at: string;
  changed_by: number;
  changed_by_name: string;
  data_snapshot: string;
}

export default function SectionsManagerPage() {
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [csrfToken, setCsrfToken] = useState('');
  const [userRole, setUserRole] = useState<'super_admin' | 'editor'>('editor');

  // Edit Modal State
  const [selectedSection, setSelectedSection] = useState<SectionItem | null>(null);
  const [editBadgeText, setEditBadgeText] = useState('');
  const [editHeading, setEditHeading] = useState('');
  const [editSubheading, setEditSubheading] = useState('');
  const [editContentBody, setEditContentBody] = useState('');
  const [editPrimaryCtaLabel, setEditPrimaryCtaLabel] = useState('');
  const [editPrimaryCtaUrl, setEditPrimaryCtaUrl] = useState('');
  const [editSecondaryCtaLabel, setEditSecondaryCtaLabel] = useState('');
  const [editSecondaryCtaUrl, setEditSecondaryCtaUrl] = useState('');
  const [editDisplayOrder, setEditDisplayOrder] = useState<number>(1);
  const [editIsVisible, setEditIsVisible] = useState<number>(1);
  const [editCustomStyles, setEditCustomStyles] = useState('');
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);

  // Phase 2: Background & Overlay Customization State
  const [bgType, setBgType] = useState<'original' | 'image' | 'video' | 'color' | 'gradient'>('original');
  const [bgImageUrl, setBgImageUrl] = useState('');
  const [bgImagePosition, setBgImagePosition] = useState<'center' | 'top' | 'bottom' | 'left' | 'right'>('center');
  const [bgImageSize, setBgImageSize] = useState<'cover' | 'contain' | 'auto'>('cover');
  const [bgImageRepeat, setBgImageRepeat] = useState<'no-repeat' | 'repeat'>('no-repeat');
  const [bgImageAttachment, setBgImageAttachment] = useState<'scroll' | 'fixed'>('scroll');
  const [bgVideoUrl, setBgVideoUrl] = useState('');
  const [bgVideoPosterUrl, setBgVideoPosterUrl] = useState('');
  const [bgVideoLoop, setBgVideoLoop] = useState(true);
  const [bgVideoMuted, setBgVideoMuted] = useState(true);
  const [bgVideoAutoplay, setBgVideoAutoplay] = useState(true);
  const [bgColorHex, setBgColorHex] = useState('#004B7A');
  const [bgGradientDirection, setBgGradientDirection] = useState<'to-r' | 'to-b' | 'to-br' | 'to-tr' | 'radial'>('to-br');
  const [bgGradientFrom, setBgGradientFrom] = useState('#004B7A');
  const [bgGradientTo, setBgGradientTo] = useState('#0B132B');
  const [bgGradientVia, setBgGradientVia] = useState('');
  const [bgGradientPreset, setBgGradientPreset] = useState('corporate-blue');
  const [overlayEnabled, setOverlayEnabled] = useState(false);
  const [overlayType, setOverlayType] = useState<'solid' | 'gradient'>('solid');
  const [overlayColor, setOverlayColor] = useState('#000000');
  const [overlayGradientFrom, setOverlayGradientFrom] = useState('#000000');
  const [overlayGradientTo, setOverlayGradientTo] = useState('#004B7A');
  const [overlayOpacity, setOverlayOpacity] = useState(50);
  const [overlayBlendMode, setOverlayBlendMode] = useState('normal');
  const [mediaPickerTarget, setMediaPickerTarget] = useState<
    | 'image'
    | 'video'
    | 'video_poster'
    | 'media_image'
    | 'media_video'
    | 'media_video_poster'
    | 'media_combo_secondary'
    | 'gallery_item'
  >('image');
  const [galleryItemIndexToPick, setGalleryItemIndexToPick] = useState<number | null>(null);
  const [urlValidationError, setUrlValidationError] = useState<string | null>(null);

  // Phase 3: Media Presentation States
  const [mediaType, setMediaType] = useState<'none' | 'image' | 'gallery' | 'slider' | 'video' | 'image_video_combo'>('none');
  const [mediaImageUrl, setMediaImageUrl] = useState('');
  const [mediaImageAlt, setMediaImageAlt] = useState('');
  const [mediaImageCaption, setMediaImageCaption] = useState('');
  const [mediaAspectRatio, setMediaAspectRatio] = useState<'auto' | '16/9' | '4/3' | '1/1' | '21/9'>('16/9');
  const [mediaRoundedCorners, setMediaRoundedCorners] = useState<'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'>('xl');
  const [mediaShadow, setMediaShadow] = useState<'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'>('lg');
  const [galleryItems, setGalleryItems] = useState<MediaItem[]>([]);
  const [sliderAutoplay, setSliderAutoplay] = useState(true);
  const [sliderIntervalMs, setSliderIntervalMs] = useState(4000);
  const [sliderShowDots, setSliderShowDots] = useState(true);
  const [sliderShowArrows, setSliderShowArrows] = useState(true);
  const [mediaVideoUrl, setMediaVideoUrl] = useState('');
  const [mediaVideoPosterUrl, setMediaVideoPosterUrl] = useState('');
  const [mediaVideoAspectRatio, setMediaVideoAspectRatio] = useState<'16/9' | '4/3' | '21/9'>('16/9');
  const [mediaVideoControls, setMediaVideoControls] = useState(true);
  const [mediaComboSecondaryUrl, setMediaComboSecondaryUrl] = useState('');

  // Phase 3: Responsive Layout States
  const [layoutVariant, setLayoutVariant] = useState<LayoutVariant>('existing');
  const [layoutVerticalAlignment, setLayoutVerticalAlignment] = useState<'top' | 'center' | 'bottom'>('center');
  const [layoutContainerMaxWidth, setLayoutContainerMaxWidth] = useState<'default' | 'narrow' | 'standard' | 'wide' | 'full'>('default');
  const [layoutReverseOnMobile, setLayoutReverseOnMobile] = useState(false);

  // Phase 4: Motion & Viewport Animations
  const [motionAnimation, setMotionAnimation] = useState<MotionAnimation>('none');
  const [motionDurationMs, setMotionDurationMs] = useState(600);
  const [motionDelayMs, setMotionDelayMs] = useState(0);
  const [motionEasing, setMotionEasing] = useState<'ease' | 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out'>('ease');
  const [motionTrigger, setMotionTrigger] = useState<'viewport' | 'load'>('viewport');
  const [motionOnce, setMotionOnce] = useState(true);

  // Phase 4: Custom Section Styling
  const [stylingPaddingY, setStylingPaddingY] = useState<'none' | 'sm' | 'md' | 'lg' | 'xl'>('md');
  const [stylingPaddingX, setStylingPaddingX] = useState<'none' | 'sm' | 'md' | 'lg' | 'xl'>('md');
  const [stylingTheme, setStylingTheme] = useState<'default' | 'light' | 'dark' | 'custom'>('default');
  const [stylingHeadingColor, setStylingHeadingColor] = useState('');
  const [stylingBodyColor, setStylingBodyColor] = useState('');
  const [stylingBorderRadius, setStylingBorderRadius] = useState<'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'>('none');
  const [stylingCustomClasses, setStylingCustomClasses] = useState('');

  const loadVisualConfigIntoState = (raw: string | null | undefined) => {
    setUrlValidationError(null);
    const cfg = parseVisualConfig(raw);
    const bg = cfg.background;
    setBgType(bg?.type || 'original');
    setBgImageUrl(bg?.imageUrl || '');
    setBgImagePosition(bg?.imagePosition || 'center');
    setBgImageSize(bg?.imageSize || 'cover');
    setBgImageRepeat(bg?.imageRepeat || 'no-repeat');
    setBgImageAttachment(bg?.imageAttachment || 'scroll');
    setBgVideoUrl(bg?.videoUrl || '');
    setBgVideoPosterUrl(bg?.videoPosterUrl || '');
    setBgVideoLoop(bg?.videoLoop ?? true);
    setBgVideoMuted(bg?.videoMuted ?? true);
    setBgVideoAutoplay(bg?.videoAutoplay ?? true);
    setBgColorHex(bg?.colorHex || '#004B7A');
    setBgGradientDirection(bg?.gradientDirection || 'to-br');
    setBgGradientFrom(bg?.gradientFrom || '#004B7A');
    setBgGradientTo(bg?.gradientTo || '#0B132B');
    setBgGradientVia(bg?.gradientVia || '');
    setBgGradientPreset(bg?.gradientPreset || 'corporate-blue');

    const ov = cfg.overlay;
    setOverlayEnabled(Boolean(ov?.enabled));
    setOverlayType(ov?.type || 'solid');
    setOverlayColor(ov?.colorHex || '#000000');
    setOverlayGradientFrom(ov?.gradientFrom || '#000000');
    setOverlayGradientTo(ov?.gradientTo || '#004B7A');
    setOverlayOpacity(ov?.opacity ?? 50);
    setOverlayBlendMode(ov?.blendMode || 'normal');

    const med = cfg.media;
    setMediaType(med?.type || 'none');
    setMediaImageUrl(med?.imageUrl || '');
    setMediaImageAlt(med?.imageAlt || '');
    setMediaImageCaption(med?.imageCaption || '');
    setMediaAspectRatio(med?.aspectRatio || '16/9');
    setMediaRoundedCorners(med?.roundedCorners || 'xl');
    setMediaShadow(med?.shadow || 'lg');
    setGalleryItems(med?.galleryItems || []);
    setSliderAutoplay(med?.sliderAutoplay ?? true);
    setSliderIntervalMs(med?.sliderIntervalMs || 4000);
    setSliderShowDots(med?.sliderShowDots ?? true);
    setSliderShowArrows(med?.sliderShowArrows ?? true);
    setMediaVideoUrl(med?.videoUrl || '');
    setMediaVideoPosterUrl(med?.videoPosterUrl || '');
    setMediaVideoAspectRatio(med?.videoAspectRatio || '16/9');
    setMediaVideoControls(med?.videoControls ?? true);
    setMediaComboSecondaryUrl(med?.comboSecondaryUrl || '');

    const lay = cfg.layout;
    setLayoutVariant(lay?.variant || 'existing');
    setLayoutVerticalAlignment(lay?.verticalAlignment || 'center');
    setLayoutContainerMaxWidth(lay?.containerMaxWidth || 'default');
    setLayoutReverseOnMobile(Boolean(lay?.reverseOnMobile));

    const mot = cfg.motion;
    setMotionAnimation(mot?.animation || 'none');
    setMotionDurationMs(mot?.durationMs ?? 600);
    setMotionDelayMs(mot?.delayMs ?? 0);
    setMotionEasing(mot?.easing || 'ease');
    setMotionTrigger(mot?.trigger || 'viewport');
    setMotionOnce(mot?.once !== false);

    const sty = cfg.styling;
    setStylingPaddingY(sty?.paddingY || 'md');
    setStylingPaddingX(sty?.paddingX || 'md');
    setStylingTheme(sty?.theme || 'default');
    setStylingHeadingColor(sty?.headingColorHex || '');
    setStylingBodyColor(sty?.bodyColorHex || '');
    setStylingBorderRadius(sty?.borderRadius || 'none');
    setStylingCustomClasses(sty?.customClasses || '');
  };

  const handleResetVisualToDefault = () => {
    setBgType('original');
    setBgImageUrl('');
    setBgVideoUrl('');
    setBgVideoPosterUrl('');
    setOverlayEnabled(false);
    setMediaType('none');
    setMediaImageUrl('');
    setMediaImageAlt('');
    setMediaImageCaption('');
    setGalleryItems([]);
    setMediaVideoUrl('');
    setMediaVideoPosterUrl('');
    setMediaComboSecondaryUrl('');
    setLayoutVariant('existing');
    setLayoutVerticalAlignment('center');
    setLayoutContainerMaxWidth('default');
    setLayoutReverseOnMobile(false);
    setMotionAnimation('none');
    setMotionDurationMs(600);
    setMotionDelayMs(0);
    setMotionEasing('ease');
    setMotionTrigger('viewport');
    setMotionOnce(true);
    setStylingPaddingY('md');
    setStylingPaddingX('md');
    setStylingTheme('default');
    setStylingHeadingColor('');
    setStylingBodyColor('');
    setStylingBorderRadius('none');
    setStylingCustomClasses('');
    setUrlValidationError(null);
    setEditCustomStyles('');
  };

  const buildSerializedVisualConfig = (): string | null => {
    const isDefaultMot = motionAnimation === 'none';
    const isDefaultSty =
      stylingTheme === 'default' &&
      !stylingHeadingColor.trim() &&
      !stylingBodyColor.trim() &&
      stylingBorderRadius === 'none' &&
      !stylingCustomClasses.trim() &&
      stylingPaddingY === 'md' &&
      stylingPaddingX === 'md';

    if (
      bgType === 'original' &&
      !overlayEnabled &&
      mediaType === 'none' &&
      layoutVariant === 'existing' &&
      isDefaultMot &&
      isDefaultSty
    ) {
      return null;
    }

    // Validate URLs
    if (bgType === 'image' && bgImageUrl.trim()) {
      if (!isAllowedMediaUrl(bgImageUrl.trim())) {
        setUrlValidationError('Background image host is not in the approved allowlist.');
        return null;
      }
    }
    if (bgType === 'video' && bgVideoUrl.trim()) {
      if (!isAllowedMediaUrl(bgVideoUrl.trim())) {
        setUrlValidationError('Background video host is not in the approved allowlist.');
        return null;
      }
    }
    if (mediaType === 'image' && mediaImageUrl.trim()) {
      if (!isAllowedMediaUrl(mediaImageUrl.trim())) {
        setUrlValidationError('Media image host is not in the approved allowlist.');
        return null;
      }
    }
    if (mediaType === 'video' && mediaVideoUrl.trim()) {
      if (!isAllowedMediaUrl(mediaVideoUrl.trim())) {
        setUrlValidationError('Media video host is not in the approved allowlist.');
        return null;
      }
    }
    if ((mediaType === 'gallery' || mediaType === 'slider') && galleryItems.length > 0) {
      for (const item of galleryItems) {
        if (item.url && !isAllowedMediaUrl(item.url)) {
          setUrlValidationError(`Gallery item URL (${item.url}) is not in the approved allowlist.`);
          return null;
        }
      }
    }
    if (mediaType === 'image_video_combo') {
      if (mediaImageUrl.trim() && !isAllowedMediaUrl(mediaImageUrl.trim())) {
        setUrlValidationError('Combo primary media host is not in the approved allowlist.');
        return null;
      }
      if (mediaComboSecondaryUrl.trim() && !isAllowedMediaUrl(mediaComboSecondaryUrl.trim())) {
        setUrlValidationError('Combo secondary media host is not in the approved allowlist.');
        return null;
      }
    }

    const config: VisualCustomizationConfig = {
      version: 1,
      background: {
        type: bgType,
        ...(bgType === 'image'
          ? {
              imageUrl: bgImageUrl.trim(),
              imagePosition: bgImagePosition,
              imageSize: bgImageSize,
              imageRepeat: bgImageRepeat,
              imageAttachment: bgImageAttachment,
            }
          : {}),
        ...(bgType === 'video'
          ? {
              videoUrl: bgVideoUrl.trim(),
              videoPosterUrl: bgVideoPosterUrl.trim() || undefined,
              videoLoop: bgVideoLoop,
              videoMuted: true,
              videoAutoplay: bgVideoAutoplay,
              videoPlaysInline: true,
            }
          : {}),
        ...(bgType === 'color'
          ? {
              colorHex: bgColorHex.trim(),
            }
          : {}),
        ...(bgType === 'gradient'
          ? {
              gradientDirection: bgGradientDirection,
              gradientFrom: bgGradientFrom.trim(),
              gradientVia: bgGradientVia.trim() || undefined,
              gradientTo: bgGradientTo.trim(),
              gradientPreset: bgGradientPreset as any,
            }
          : {}),
      },
      overlay: {
        enabled: overlayEnabled,
        ...(overlayEnabled
          ? {
              type: overlayType,
              colorHex: overlayType === 'solid' ? overlayColor.trim() : undefined,
              gradientFrom: overlayType === 'gradient' ? overlayGradientFrom.trim() : undefined,
              gradientTo: overlayType === 'gradient' ? overlayGradientTo.trim() : undefined,
              opacity: overlayOpacity,
              blendMode: overlayBlendMode as any,
            }
          : {}),
      },
      media: {
        type: mediaType,
        ...(mediaType === 'image'
          ? {
              imageUrl: mediaImageUrl.trim(),
              imageAlt: mediaImageAlt.trim(),
              imageCaption: mediaImageCaption.trim(),
              aspectRatio: mediaAspectRatio,
              roundedCorners: mediaRoundedCorners,
              shadow: mediaShadow,
            }
          : {}),
        ...(mediaType === 'gallery' || mediaType === 'slider'
          ? {
              galleryItems: galleryItems.filter((i) => i.url.trim().length > 0),
              sliderAutoplay,
              sliderIntervalMs,
              sliderShowDots,
              sliderShowArrows,
            }
          : {}),
        ...(mediaType === 'video'
          ? {
              videoUrl: mediaVideoUrl.trim(),
              videoPosterUrl: mediaVideoPosterUrl.trim() || undefined,
              videoAspectRatio: mediaVideoAspectRatio,
              videoControls: mediaVideoControls,
            }
          : {}),
        ...(mediaType === 'image_video_combo'
          ? {
              imageUrl: mediaImageUrl.trim(),
              comboSecondaryUrl: mediaComboSecondaryUrl.trim(),
              aspectRatio: mediaAspectRatio,
            }
          : {}),
      },
      layout: {
        variant: layoutVariant,
        verticalAlignment: layoutVerticalAlignment,
        containerMaxWidth: layoutContainerMaxWidth,
        reverseOnMobile: layoutReverseOnMobile,
      },
      motion: {
        animation: motionAnimation,
        durationMs: motionDurationMs,
        delayMs: motionDelayMs,
        easing: motionEasing,
        trigger: motionTrigger,
        once: motionOnce,
      },
      styling: {
        paddingY: stylingPaddingY,
        paddingX: stylingPaddingX,
        theme: stylingTheme,
        headingColorHex: stylingHeadingColor.trim() || undefined,
        bodyColorHex: stylingBodyColor.trim() || undefined,
        borderRadius: stylingBorderRadius,
        customClasses: sanitizeCustomClasses(stylingCustomClasses),
      },
    };
    return serializeVisualConfig(config);
  };

  // OCC & Action states
  const [actionLoading, setActionLoading] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // History & Rollback Modal State
  const [historySection, setHistorySection] = useState<SectionItem | null>(null);
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [rollbackTarget, setRollbackTarget] = useState<RevisionItem | null>(null);
  const [rollbackLoading, setRollbackLoading] = useState(false);

  const fetchSections = async () => {
    try {
      const res = await fetch('/api/admin/sections');
      const data = await res.json();
      if (data.success) {
        setSections(data.sections);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSections();
    fetch('/api/admin/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.authenticated) {
          setCsrfToken(data.csrfToken);
          setUserRole(data.user.role);
        }
      });
  }, []);

  const openEditModal = (sec: SectionItem) => {
    setSelectedSection(sec);
    setEditBadgeText(sec.draft_badge_text || '');
    setEditHeading(sec.draft_heading || sec.published_heading);
    setEditSubheading(sec.draft_subheading || '');
    setEditContentBody(sec.draft_content_body || '');
    setEditPrimaryCtaLabel(sec.draft_primary_cta_label || '');
    setEditPrimaryCtaUrl(sec.draft_primary_cta_url || '');
    setEditSecondaryCtaLabel(sec.draft_secondary_cta_label || '');
    setEditSecondaryCtaUrl(sec.draft_secondary_cta_url || '');
    setEditDisplayOrder(sec.draft_display_order);
    setEditIsVisible(sec.draft_is_visible);
    setEditCustomStyles(sec.draft_custom_styles || sec.published_custom_styles || '');
    loadVisualConfigIntoState(sec.draft_custom_styles || sec.published_custom_styles);
    setConflictError(null);
    setFeedback(null);
  };

  const reloadFreshSection = async () => {
    if (!selectedSection) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/sections/${selectedSection.id}`);
      const data = await res.json();
      if (data.success) {
        const fresh = data.section;
        setSelectedSection(fresh);
        setEditBadgeText(fresh.draft_badge_text || '');
        setEditHeading(fresh.draft_heading || fresh.published_heading);
        setEditSubheading(fresh.draft_subheading || '');
        setEditContentBody(fresh.draft_content_body || '');
        setEditPrimaryCtaLabel(fresh.draft_primary_cta_label || '');
        setEditPrimaryCtaUrl(fresh.draft_primary_cta_url || '');
        setEditSecondaryCtaLabel(fresh.draft_secondary_cta_label || '');
        setEditSecondaryCtaUrl(fresh.draft_secondary_cta_url || '');
        setEditDisplayOrder(fresh.draft_display_order);
        setEditIsVisible(fresh.draft_is_visible);
        setEditCustomStyles(fresh.draft_custom_styles || fresh.published_custom_styles || '');
        loadVisualConfigIntoState(fresh.draft_custom_styles || fresh.published_custom_styles);
        setConflictError(null);
        setFeedback({ type: 'success', message: 'Reloaded freshest version from database.' });
        fetchSections();
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedSection) return;
    setUrlValidationError(null);

    // Explicit approved-host check on media & video URLs
    if (bgType === 'image' && bgImageUrl.trim()) {
      if (!isAllowedMediaUrl(bgImageUrl.trim())) {
        setUrlValidationError(
          `Security Notice: External media host is not in the approved allowlist (approved: ${APPROVED_EXTERNAL_MEDIA_HOSTS.slice(0, 5).join(', ')}, or local /uploads/).`
        );
        return;
      }
    }

    if (bgType === 'video' && bgVideoUrl.trim()) {
      if (!isAllowedMediaUrl(bgVideoUrl.trim())) {
        setUrlValidationError(
          `Security Notice: External video host is not in the approved allowlist (approved: ${APPROVED_EXTERNAL_MEDIA_HOSTS.slice(0, 5).join(', ')}, or local /uploads/).`
        );
        return;
      }
    }

    setActionLoading(true);
    setConflictError(null);
    setFeedback(null);

    const serializedCustomStyles = buildSerializedVisualConfig();

    try {
      const res = await fetch(`/api/admin/sections/${selectedSection.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          badgeText: editBadgeText || null,
          heading: editHeading,
          subheading: editSubheading || null,
          contentBody: editContentBody || null,
          primaryCtaLabel: editPrimaryCtaLabel || null,
          primaryCtaUrl: editPrimaryCtaUrl || null,
          secondaryCtaLabel: editSecondaryCtaLabel || null,
          secondaryCtaUrl: editSecondaryCtaUrl || null,
          customStyles: serializedCustomStyles,
          displayOrder: editDisplayOrder,
          isVisible: editIsVisible,
          concurrencyToken: selectedSection.concurrency_token,
        }),
      });

      const data = await res.json();

      if (res.status === 409 || data.code === 'CONCURRENCY_CONFLICT') {
        setConflictError(
          'Optimistic Concurrency Conflict: This section was modified by another administrator after you opened it. Please reload fresh content before making further changes.'
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to update section draft');
      }

      setFeedback({ type: 'success', message: 'Draft saved successfully. Ready for preview or publishing.' });
      setEditCustomStyles(serializedCustomStyles || '');
      setSelectedSection({
        ...selectedSection,
        draft_badge_text: editBadgeText || null,
        draft_heading: editHeading,
        draft_subheading: editSubheading || null,
        draft_content_body: editContentBody || null,
        draft_primary_cta_label: editPrimaryCtaLabel || null,
        draft_primary_cta_url: editPrimaryCtaUrl || null,
        draft_secondary_cta_label: editSecondaryCtaLabel || null,
        draft_secondary_cta_url: editSecondaryCtaUrl || null,
        draft_custom_styles: serializedCustomStyles,
        draft_display_order: editDisplayOrder,
        draft_is_visible: editIsVisible,
        has_unpublished_changes: 1,
        concurrency_token: data.newConcurrencyToken,
      });

      fetchSections();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedSection) return;
    if (userRole !== 'super_admin') {
      alert('Only SUPER_ADMIN users possess live publishing authority.');
      return;
    }

    if (!confirm(`Are you sure you want to publish section "${selectedSection.section_key}" to the live website?`)) {
      return;
    }

    setActionLoading(true);
    setConflictError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/sections/${selectedSection.id}/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          concurrencyToken: selectedSection.concurrency_token,
        }),
      });

      const data = await res.json();

      if (res.status === 409 || data.code === 'CONCURRENCY_CONFLICT') {
        setConflictError(
          'Optimistic Concurrency Conflict: Content was modified by another administrator. Reload fresh content.'
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Publishing failed');
      }

      setFeedback({
        type: 'success',
        message: `Section successfully published live as Version ${data.versionNumber}! Historical revision archived.`,
      });

      // Update state
      setSelectedSection({
        ...selectedSection,
        published_heading: editHeading,
        published_subheading: editSubheading || null,
        published_badge_text: editBadgeText || null,
        published_content_body: editContentBody || null,
        published_primary_cta_label: editPrimaryCtaLabel || null,
        published_primary_cta_url: editPrimaryCtaUrl || null,
        published_secondary_cta_label: editSecondaryCtaLabel || null,
        published_secondary_cta_url: editSecondaryCtaUrl || null,
        published_display_order: editDisplayOrder,
        published_is_visible: editIsVisible,
        has_unpublished_changes: 0,
        concurrency_token: data.newConcurrencyToken,
      });

      fetchSections();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDiscard = async () => {
    if (!selectedSection) return;

    if (!confirm(`Discard all unpublished draft changes for "${selectedSection.section_key}" and revert to live published copy?`)) {
      return;
    }

    setActionLoading(true);
    setConflictError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/sections/${selectedSection.id}/discard`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          concurrencyToken: selectedSection.concurrency_token,
        }),
      });

      const data = await res.json();

      if (res.status === 409 || data.code === 'CONCURRENCY_CONFLICT') {
        setConflictError('Optimistic Concurrency Conflict: Please reload fresh content.');
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Discard failed');
      }

      setFeedback({ type: 'success', message: 'Unpublished draft changes discarded. Reverted to published content.' });

      // Reset fields to published
      setEditBadgeText(selectedSection.published_badge_text || '');
      setEditHeading(selectedSection.published_heading);
      setEditSubheading(selectedSection.published_subheading || '');
      setEditContentBody(selectedSection.published_content_body || '');
      setEditPrimaryCtaLabel(selectedSection.published_primary_cta_label || '');
      setEditPrimaryCtaUrl(selectedSection.published_primary_cta_url || '');
      setEditSecondaryCtaLabel(selectedSection.published_secondary_cta_label || '');
      setEditSecondaryCtaUrl(selectedSection.published_secondary_cta_url || '');
      setEditDisplayOrder(selectedSection.published_display_order);
      setEditIsVisible(selectedSection.published_is_visible);

      setSelectedSection({
        ...selectedSection,
        has_unpublished_changes: 0,
        concurrency_token: data.newConcurrencyToken,
      });

      fetchSections();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const openHistoryModal = async (sec: SectionItem) => {
    setHistorySection(sec);
    setHistoryLoading(true);
    setRollbackTarget(null);
    try {
      const res = await fetch(`/api/admin/sections/${sec.id}/revisions`);
      const data = await res.json();
      if (data.success) {
        setRevisions(data.revisions);
      }
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleExecuteRollback = async () => {
    if (!historySection || !rollbackTarget) return;

    if (userRole !== 'super_admin') {
      alert('Only SUPER_ADMIN users possess rollback authority.');
      return;
    }

    setRollbackLoading(true);

    try {
      const res = await fetch(`/api/admin/sections/${historySection.id}/rollback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({
          targetVersionNumber: rollbackTarget.version_number,
          concurrencyToken: historySection.concurrency_token,
        }),
      });

      const data = await res.json();

      if (res.status === 409 || data.code === 'CONCURRENCY_CONFLICT') {
        alert('Concurrency conflict detected during rollback. Please reload.');
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Rollback execution failed');
      }

      alert(`Successfully rolled back to Version ${rollbackTarget.version_number}! Pre-rollback snapshot archived as safety backup.`);
      setHistorySection(null);
      setRollbackTarget(null);
      fetchSections();
    } catch (err: any) {
      alert(`Rollback failed: ${err.message}`);
    } finally {
      setRollbackLoading(false);
    }
  };

  const filteredSections = sections.filter((sec) => {
    const matchesTab =
      activeTab === 'all' ||
      (activeTab === 'homepage' && sec.page_slug === '/') ||
      (activeTab === 'about' && sec.page_slug === '/about') ||
      (activeTab === 'services' && sec.page_slug === '/services') ||
      (activeTab === 'contact' && sec.page_slug === '/contact');

    const matchesSearch =
      sec.section_key.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sec.published_heading.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sec.page_title.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <Layers className="w-6 h-6 text-[#0A2540]" />
            <h1 className="text-2xl font-bold text-slate-900">Homepage & Section Content Editor</h1>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Manage modular section copy, headings, CTAs, display order and visibility across all website pages with atomic publishing, optimistic concurrency protection, and historical rollback.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            href="/admin/pages"
            className="inline-flex items-center space-x-2 px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 transition-colors shadow-sm"
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Manage Page Metadata</span>
          </Link>
          <a
            href="/api/admin/preview?slug=/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg text-sm font-semibold shadow-sm transition-colors"
          >
            <Eye className="w-4 h-4 text-slate-950" />
            <span>Live Draft Preview</span>
          </a>
        </div>
      </div>

      {/* Tabs and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-lg w-full sm:w-auto overflow-x-auto">
          {[
            { id: 'all', label: 'All Sections', count: sections.length },
            { id: 'homepage', label: 'Homepage (/)', count: sections.filter((s) => s.page_slug === '/').length },
            { id: 'about', label: 'About Us (/about)', count: sections.filter((s) => s.page_slug === '/about').length },
            { id: 'services', label: 'Services (/services)', count: sections.filter((s) => s.page_slug === '/services').length },
            { id: 'contact', label: 'Contact (/contact)', count: sections.filter((s) => s.page_slug === '/contact').length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center space-x-1.5 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-[#0A2540] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${activeTab === tab.id ? 'bg-slate-100 text-[#0A2540]' : 'bg-slate-200 text-slate-600'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search section key or heading..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent"
          />
        </div>
      </div>

      {/* Sections Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[#00D4B2]" />
            Loading CMS section inventory...
          </div>
        ) : filteredSections.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            No sections match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Order & Section</th>
                  <th className="py-3 px-4">Page Context</th>
                  <th className="py-3 px-4">Published Heading</th>
                  <th className="py-3 px-4">Draft Status</th>
                  <th className="py-3 px-4">Visibility</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSections.map((sec) => (
                  <tr key={sec.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-bold">
                          #{sec.draft_display_order}
                        </span>
                        <div>
                          <div className="font-semibold text-slate-900 text-xs sm:text-sm font-mono">
                            {sec.section_key}
                          </div>
                          {sec.draft_badge_text && (
                            <span className="inline-block text-[10px] text-cyan-800 bg-cyan-50 px-1.5 py-0.5 rounded mt-0.5">
                              {sec.draft_badge_text}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-800 border border-blue-200">
                        {sec.page_title} ({sec.page_slug})
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-slate-900 font-medium truncate text-xs sm:text-sm">
                        {sec.published_heading}
                      </p>
                      {sec.published_subheading && (
                        <p className="text-slate-500 text-xs truncate mt-0.5">
                          {sec.published_subheading}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {sec.has_unpublished_changes === 1 ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          <Clock className="w-3 h-3 mr-1 text-amber-600 animate-pulse" />
                          Draft Changes Pending
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                          Published / In-Sync
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {sec.draft_is_visible === 1 ? (
                        <span className="inline-flex items-center text-xs font-medium text-emerald-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5"></span>
                          Visible
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-xs font-medium text-slate-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300 mr-1.5"></span>
                          Hidden
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => openEditModal(sec)}
                          className="inline-flex items-center space-x-1 px-3 py-1.5 bg-[#0A2540] hover:bg-[#0D3056] text-white rounded-md text-xs font-semibold transition-colors shadow-sm"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => openHistoryModal(sec)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1.5 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-md text-xs font-medium transition-colors"
                          title="View Revision History & Rollback"
                        >
                          <History className="w-3.5 h-3.5 text-slate-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Section Modal */}
      {selectedSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80 rounded-t-2xl">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-mono font-bold bg-[#0A2540] text-white px-2 py-0.5 rounded">
                    {selectedSection.section_key}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Edit Section Content
                  </h3>
                  <span className="text-xs text-slate-500">
                    ({selectedSection.page_title})
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Draft/Published isolation active. Edits modify draft copy until published.
                </p>
              </div>
              <button
                onClick={() => setSelectedSection(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-sm">
              {/* Concurrency Conflict Banner */}
              {conflictError && (
                <div className="p-4 bg-red-50 border border-red-300 rounded-xl text-red-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
                  <div className="flex items-start space-x-2.5">
                    <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-xs uppercase tracking-wide text-red-800">
                        Optimistic Concurrency Conflict
                      </h4>
                      <p className="text-xs mt-0.5 text-red-700">{conflictError}</p>
                    </div>
                  </div>
                  <button
                    onClick={reloadFreshSection}
                    disabled={actionLoading}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors whitespace-nowrap self-start sm:self-auto"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${actionLoading ? 'animate-spin' : ''}`} />
                    <span>Reload Fresh Content</span>
                  </button>
                </div>
              )}

              {/* Feedback Alert */}
              {feedback && (
                <div
                  className={`p-3 rounded-lg text-xs font-medium flex items-center space-x-2 ${
                    feedback.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              {/* Form Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Badge Text (Tagline)
                  </label>
                  <input
                    type="text"
                    value={editBadgeText}
                    onChange={(e) => setEditBadgeText(e.target.value)}
                    placeholder="e.g. Enterprise Technology Solutions"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Section Heading <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={editHeading}
                    onChange={(e) => setEditHeading(e.target.value)}
                    required
                    placeholder="Enter main section heading..."
                    className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subheading / Supporting Description
                  </label>
                  <textarea
                    rows={2}
                    value={editSubheading}
                    onChange={(e) => setEditSubheading(e.target.value)}
                    placeholder="Brief explanatory subheading..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Content Body (Paragraphs or JSON details)
                    </label>
                    {selectedSection?.section_key === 'stats_counter' && (
                      <button
                        type="button"
                        onClick={() => {
                          const defaultStats = [
                            { id: 'stat_1', label: 'Digital Disciplines', value: '5 Core Pillars', subtext: 'Web, Marketing, Branding, Mail & Cloud', colorTheme: 'blue' },
                            { id: 'stat_2', label: 'Web Packages', value: 'From LKR 25,000', subtext: 'Starter • Business • Pro Tier Offerings', colorTheme: 'orange' },
                            { id: 'stat_3', label: 'Software Commerce', value: 'Digital Hub Ecosystem', subtext: 'Licensed Software Facilitation', colorTheme: 'blue' },
                            { id: 'stat_4', label: 'Concept Portfolio', value: '6 Concept Demos', subtext: 'Interactive Mockup Showcase', colorTheme: 'dark' },
                          ];
                          setEditContentBody(JSON.stringify(defaultStats, null, 2));
                        }}
                        className="text-[11px] font-bold text-brand-orange hover:underline flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3 text-brand-orange" />
                        <span>Pre-fill 4 Stats Schema</span>
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={selectedSection?.section_key === 'stats_counter' ? 8 : 4}
                    value={editContentBody}
                    onChange={(e) => setEditContentBody(e.target.value)}
                    placeholder={
                      selectedSection?.section_key === 'stats_counter'
                        ? '[{"id": "stat_1", "label": "...", "value": "...", "subtext": "...", "colorTheme": "blue"}, ...]'
                        : 'Main paragraph text or markdown content...'
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent font-mono text-xs"
                  />
                  {selectedSection?.section_key === 'stats_counter' && (
                    <p className="text-[11px] text-slate-500 mt-1">
                      Accepts a JSON array of 1 to 4 metric items with properties: <code className="text-brand-blue font-bold">id</code>, <code className="text-brand-blue font-bold">label</code>, <code className="text-brand-blue font-bold">value</code>, <code className="text-brand-blue font-bold">subtext</code>, <code className="text-brand-blue font-bold">colorTheme</code> ('blue' | 'orange' | 'dark' | 'ocean').
                    </p>
                  )}
                </div>

                {/* Phase 2: Background & Overlay Customization */}
                <div className="sm:col-span-2 border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <Palette className="w-4 h-4 text-brand-blue" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Background &amp; Overlay Customization (Phase 2)
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Configure optional background visual layers and color/gradient overlays.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {bgType !== 'original' || overlayEnabled ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                          Customized ({bgType})
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                          Default (Original)
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={handleResetVisualToDefault}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1"
                        title="Reset background and overlay to original defaults"
                      >
                        <RotateCcw className="w-3 h-3" /> Reset to Default
                      </button>
                    </div>
                  </div>

                  {urlValidationError && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-700">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{urlValidationError}</span>
                    </div>
                  )}

                  {/* Background Type Segmented Selector */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Background Type
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {[
                        { id: 'original', label: 'Original', desc: 'Default CSS', icon: Layers },
                        { id: 'image', label: 'Image', desc: 'Photo / Upload', icon: ImageIcon },
                        { id: 'video', label: 'Video', desc: 'MP4 / WebM', icon: Video },
                        { id: 'color', label: 'Solid Color', desc: 'Hex Palette', icon: Palette },
                        { id: 'gradient', label: 'Gradient', desc: 'Color Flow', icon: Sliders },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const isSelected = bgType === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setBgType(tab.id as any);
                              setUrlValidationError(null);
                            }}
                            className={`p-2.5 rounded-lg border text-left transition-all ${
                              isSelected
                                ? 'bg-brand-blue text-white border-brand-blue shadow-sm'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-bold text-xs">
                              <Icon className="w-3.5 h-3.5" />
                              <span>{tab.label}</span>
                            </div>
                            <p className={`text-[10px] mt-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                              {tab.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dynamic Panel based on Background Type */}
                  {bgType === 'image' && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-slate-700">
                          Background Image URL
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setMediaPickerTarget('image');
                            setIsMediaPickerOpen(true);
                          }}
                          className="text-xs font-semibold text-brand-blue hover:underline flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3 text-[#00D4B2]" /> Browse Media Library
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={bgImageUrl}
                          onChange={(e) => {
                            setBgImageUrl(e.target.value);
                            setUrlValidationError(null);
                          }}
                          placeholder="/uploads/... or https://images.unsplash.com/..."
                          className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setMediaPickerTarget('image');
                            setIsMediaPickerOpen(true);
                          }}
                          className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 whitespace-nowrap"
                        >
                          Select Media
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sizing</label>
                          <select
                            value={bgImageSize}
                            onChange={(e) => setBgImageSize(e.target.value as any)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="cover">Cover (Fill)</option>
                            <option value="contain">Contain (Fit)</option>
                            <option value="auto">Auto (Original)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Position</label>
                          <select
                            value={bgImagePosition}
                            onChange={(e) => setBgImagePosition(e.target.value as any)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="center">Center</option>
                            <option value="top">Top</option>
                            <option value="bottom">Bottom</option>
                            <option value="left">Left</option>
                            <option value="right">Right</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Attachment</label>
                          <select
                            value={bgImageAttachment}
                            onChange={(e) => setBgImageAttachment(e.target.value as any)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="scroll">Scroll (Normal)</option>
                            <option value="fixed">Fixed (Parallax)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Repeat</label>
                          <select
                            value={bgImageRepeat}
                            onChange={(e) => setBgImageRepeat(e.target.value as any)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="no-repeat">No Repeat</option>
                            <option value="repeat">Repeat Pattern</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {bgType === 'video' && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-slate-700">
                          Background Video URL (MP4 / WebM)
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setMediaPickerTarget('video');
                            setIsMediaPickerOpen(true);
                          }}
                          className="text-xs font-semibold text-brand-blue hover:underline flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3 text-[#00D4B2]" /> Browse Media Library
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={bgVideoUrl}
                          onChange={(e) => {
                            setBgVideoUrl(e.target.value);
                            setUrlValidationError(null);
                          }}
                          placeholder="/uploads/... or https://commondatastorage.googleapis.com/..."
                          className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setMediaPickerTarget('video');
                            setIsMediaPickerOpen(true);
                          }}
                          className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 whitespace-nowrap"
                        >
                          Select Video
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Poster Fallback Image URL (Shown while loading or on mobile)
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setMediaPickerTarget('video_poster');
                              setIsMediaPickerOpen(true);
                            }}
                            className="text-[11px] font-semibold text-brand-blue hover:underline"
                          >
                            Browse Media
                          </button>
                        </div>
                        <input
                          type="text"
                          value={bgVideoPosterUrl}
                          onChange={(e) => setBgVideoPosterUrl(e.target.value)}
                          placeholder="/uploads/poster.jpg"
                          className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg font-mono"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-700">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bgVideoAutoplay}
                            onChange={(e) => setBgVideoAutoplay(e.target.checked)}
                            className="rounded text-brand-blue"
                          />
                          <span>Autoplay</span>
                        </label>
                        <label className="flex items-center gap-1.5 text-slate-500" title="Browser policy strictly requires muted for background autoplay">
                          <input
                            type="checkbox"
                            checked={true}
                            disabled
                            className="rounded text-slate-400"
                          />
                          <span>Muted (Mandatory for Autoplay)</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bgVideoLoop}
                            onChange={(e) => setBgVideoLoop(e.target.checked)}
                            className="rounded text-brand-blue"
                          />
                          <span>Loop Continuously</span>
                        </label>
                      </div>
                    </div>
                  )}

                  {bgType === 'color' && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-3">
                      <label className="block text-xs font-semibold text-slate-700">
                        Solid Background Color
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          value={bgColorHex}
                          onChange={(e) => setBgColorHex(e.target.value)}
                          className="w-10 h-10 p-0 border border-slate-300 rounded-lg cursor-pointer bg-white"
                        />
                        <input
                          type="text"
                          value={bgColorHex}
                          onChange={(e) => setBgColorHex(e.target.value)}
                          placeholder="#004B7A"
                          className="w-32 px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono uppercase"
                        />
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] text-slate-500 font-semibold mr-1">Presets:</span>
                          {[
                            { hex: '#004B7A', label: 'Nexilanka Blue' },
                            { hex: '#0B132B', label: 'Midnight Dark' },
                            { hex: '#0F172A', label: 'Slate 900' },
                            { hex: '#1E293B', label: 'Slate 800' },
                            { hex: '#F8FAFC', label: 'Off-White' },
                            { hex: '#FFFFFF', label: 'White' },
                            { hex: '#FF7A00', label: 'Orange' },
                          ].map((preset) => (
                            <button
                              key={preset.hex}
                              type="button"
                              onClick={() => setBgColorHex(preset.hex)}
                              className="w-6 h-6 rounded-full border border-slate-300 shadow-xs hover:scale-110 transition-transform"
                              style={{ backgroundColor: preset.hex }}
                              title={`${preset.label} (${preset.hex})`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {bgType === 'gradient' && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-slate-700">
                          Gradient Presets &amp; Custom Flow
                        </label>
                        <div className="flex items-center gap-1.5">
                          {[
                            { id: 'corporate-blue', from: '#004B7A', to: '#0B132B', dir: 'to-br', label: 'Corporate Blue' },
                            { id: 'midnight-navy', from: '#0F172A', to: '#1E293B', dir: 'to-b', label: 'Midnight Slate' },
                            { id: 'sunrise-accent', from: '#FF7A00', to: '#004B7A', dir: 'to-r', label: 'Sunrise Flame' },
                            { id: 'clean-ice', from: '#EFF6FF', to: '#F8FAFC', dir: 'to-b', label: 'Clean Ice' },
                          ].map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setBgGradientFrom(preset.from);
                                setBgGradientTo(preset.to);
                                setBgGradientDirection(preset.dir as any);
                                setBgGradientPreset(preset.id);
                              }}
                              className="px-2 py-1 text-[10px] font-semibold border border-slate-200 rounded bg-slate-50 hover:bg-slate-100 text-slate-700"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Direction</label>
                          <select
                            value={bgGradientDirection}
                            onChange={(e) => setBgGradientDirection(e.target.value as any)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="to-r">To Right &rarr;</option>
                            <option value="to-b">To Bottom &darr;</option>
                            <option value="to-br">To Bottom Right &searr;</option>
                            <option value="to-tr">To Top Right &nearr;</option>
                            <option value="radial">Radial (Center Out)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">From Color</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={bgGradientFrom}
                              onChange={(e) => setBgGradientFrom(e.target.value)}
                              className="w-8 h-8 p-0 border border-slate-300 rounded cursor-pointer bg-white"
                            />
                            <input
                              type="text"
                              value={bgGradientFrom}
                              onChange={(e) => setBgGradientFrom(e.target.value)}
                              className="flex-1 px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-mono uppercase"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">To Color</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={bgGradientTo}
                              onChange={(e) => setBgGradientTo(e.target.value)}
                              className="w-8 h-8 p-0 border border-slate-300 rounded cursor-pointer bg-white"
                            />
                            <input
                              type="text"
                              value={bgGradientTo}
                              onChange={(e) => setBgGradientTo(e.target.value)}
                              className="flex-1 px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-mono uppercase"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Overlay Settings Card */}
                  <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={overlayEnabled}
                          onChange={(e) => setOverlayEnabled(e.target.checked)}
                          className="rounded text-brand-blue"
                        />
                        <span className="text-xs font-bold text-slate-800">
                          Enable Visual Overlay Layer
                        </span>
                      </label>
                      <span className="text-[11px] text-slate-500">
                        Adds contrast and ensures readability over images and videos
                      </span>
                    </div>

                    {overlayEnabled && (
                      <div className="pt-2 border-t border-slate-100 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Overlay Type</label>
                            <select
                              value={overlayType}
                              onChange={(e) => setOverlayType(e.target.value as any)}
                              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="solid">Solid Color</option>
                              <option value="gradient">Linear Gradient</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              {overlayType === 'solid' ? 'Color' : 'Gradient Stops'}
                            </label>
                            {overlayType === 'solid' ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color"
                                  value={overlayColor}
                                  onChange={(e) => setOverlayColor(e.target.value)}
                                  className="w-8 h-8 p-0 border border-slate-300 rounded cursor-pointer bg-white"
                                />
                                <input
                                  type="text"
                                  value={overlayColor}
                                  onChange={(e) => setOverlayColor(e.target.value)}
                                  className="flex-1 px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-mono uppercase"
                                />
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color"
                                  value={overlayGradientFrom}
                                  onChange={(e) => setOverlayGradientFrom(e.target.value)}
                                  className="w-8 h-8 p-0 border border-slate-300 rounded cursor-pointer bg-white"
                                  title="Gradient From"
                                />
                                <input
                                  type="color"
                                  value={overlayGradientTo}
                                  onChange={(e) => setOverlayGradientTo(e.target.value)}
                                  className="w-8 h-8 p-0 border border-slate-300 rounded cursor-pointer bg-white"
                                  title="Gradient To"
                                />
                              </div>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-[11px] font-semibold text-slate-600">Opacity</label>
                              <span className="text-[11px] font-mono font-bold text-slate-700">{overlayOpacity}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="5"
                              value={overlayOpacity}
                              onChange={(e) => setOverlayOpacity(parseInt(e.target.value, 10))}
                              className="w-full accent-brand-blue cursor-pointer"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Blend Mode</label>
                            <select
                              value={overlayBlendMode}
                              onChange={(e) => setOverlayBlendMode(e.target.value)}
                              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="normal">Normal</option>
                              <option value="multiply">Multiply (Darken)</option>
                              <option value="screen">Screen (Lighten)</option>
                              <option value="overlay">Overlay (Vibrant)</option>
                              <option value="darken">Darken</option>
                              <option value="lighten">Lighten</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Live Interactive Miniature Preview */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                        Interactive Visual Preview
                      </span>
                      <span className="text-[10px] text-slate-400">Simulated Section Canvas</span>
                    </div>
                    <div className="relative h-28 w-full rounded-xl border border-slate-300 overflow-hidden shadow-inner flex items-center justify-center bg-slate-900">
                      <VisualBackgroundLayer
                        config={{
                          version: 1,
                          background: {
                            type: bgType,
                            imageUrl: bgImageUrl,
                            imagePosition: bgImagePosition,
                            imageSize: bgImageSize,
                            imageRepeat: bgImageRepeat,
                            imageAttachment: bgImageAttachment,
                            videoUrl: bgVideoUrl,
                            videoPosterUrl: bgVideoPosterUrl,
                            colorHex: bgColorHex,
                            gradientDirection: bgGradientDirection,
                            gradientFrom: bgGradientFrom,
                            gradientVia: bgGradientVia,
                            gradientTo: bgGradientTo,
                          },
                          overlay: {
                            enabled: overlayEnabled,
                            type: overlayType,
                            colorHex: overlayColor,
                            gradientFrom: overlayGradientFrom,
                            gradientTo: overlayGradientTo,
                            opacity: overlayOpacity,
                            blendMode: overlayBlendMode as any,
                          },
                        }}
                      />
                      <div className="relative z-10 text-center px-4 py-2 bg-black/40 backdrop-blur-xs rounded-lg text-white border border-white/10 max-w-sm">
                        <p className="text-xs font-bold truncate">{editHeading || 'Section Heading Preview'}</p>
                        <p className="text-[10px] opacity-80 mt-0.5">
                          {bgType.toUpperCase()} BG &bull; {overlayEnabled ? `OVERLAY ${overlayOpacity}%` : 'NO OVERLAY'}
                        </p>
                        {(layoutVariant !== 'existing' || mediaType !== 'none') && (
                          <p className="text-[10px] text-amber-300 font-medium mt-0.5">
                            LAYOUT: {layoutVariant} &bull; MEDIA: {mediaType.toUpperCase()}
                          </p>
                        )}
                        {(motionAnimation !== 'none' || stylingTheme !== 'default' || stylingBorderRadius !== 'none') && (
                          <p className="text-[10px] text-cyan-300 font-medium mt-0.5">
                            MOTION: {motionAnimation.toUpperCase()} &bull; THEME: {stylingTheme.toUpperCase()}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Phase 3: Responsive Layout Architecture */}
                <div className="sm:col-span-2 border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <Layout className="w-4 h-4 text-brand-orange" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Responsive Layout Architecture (Phase 3)
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Configure multi-column arrangement, ordering, and viewport container boundaries.
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-brand-blue border border-blue-200">
                      {layoutVariant === 'existing' ? 'Default Layout' : `Active: ${layoutVariant}`}
                    </span>
                  </div>

                  {/* Layout Variant Dropdown / Selector */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Layout Arrangement Variant
                    </label>
                    <select
                      value={layoutVariant}
                      onChange={(e) => setLayoutVariant(e.target.value as LayoutVariant)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-medium"
                    >
                      <option value="existing">Existing Section Layout (Untouched Default)</option>
                      <option value="content_left_media_right">Content Left &bull; Media Right (2-Col Split)</option>
                      <option value="content_right_media_left">Media Left &bull; Content Right (2-Col Split)</option>
                      <option value="content_above_media_below">Content Above &bull; Media Below (Stacked)</option>
                      <option value="media_above_content_below">Media Above &bull; Content Below (Stacked)</option>
                      <option value="media_background_content_overlay">Media Backdrop &bull; Frosted Card Overlay</option>
                      <option value="split_50_50">Split 50 / 50 Balanced Grid</option>
                      <option value="split_60_40">Split 60 / 40 (Content Dominant)</option>
                      <option value="split_40_60">Split 40 / 60 (Media Dominant)</option>
                      <option value="card_grid">Dual Card Grid Layout</option>
                      <option value="full_width_banner">Full Width Centered Banner</option>
                      <option value="compact_row">Compact Horizontal Row</option>
                    </select>
                  </div>

                  {layoutVariant !== 'existing' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Vertical Alignment
                        </label>
                        <select
                          value={layoutVerticalAlignment}
                          onChange={(e) => setLayoutVerticalAlignment(e.target.value as any)}
                          className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="center">Center (Balanced)</option>
                          <option value="top">Top (Header-aligned)</option>
                          <option value="bottom">Bottom</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Container Max Width
                        </label>
                        <select
                          value={layoutContainerMaxWidth}
                          onChange={(e) => setLayoutContainerMaxWidth(e.target.value as any)}
                          className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="default">Default Section Boundary</option>
                          <option value="narrow">Narrow (max-w-3xl)</option>
                          <option value="standard">Standard (max-w-5xl)</option>
                          <option value="wide">Wide (max-w-7xl)</option>
                          <option value="full">Full Viewport Edge</option>
                        </select>
                      </div>

                      <div className="flex items-center pt-5">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={layoutReverseOnMobile}
                            onChange={(e) => setLayoutReverseOnMobile(e.target.checked)}
                            className="rounded text-brand-orange"
                          />
                          <span>Reverse Column Order on Mobile (&lt;768px)</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* Phase 3: Media Presentation Components */}
                <div className="sm:col-span-2 border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <Grid className="w-4 h-4 text-brand-blue" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Media Presentation Components (Phase 3)
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Add optional single images, multi-image galleries, touch sliders, or video showcase components.
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {mediaType === 'none' ? 'No Media Component' : `Type: ${mediaType}`}
                    </span>
                  </div>

                  {/* Media Type Segmented Controls */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Component Type
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                      {[
                        { id: 'none', label: 'None', desc: 'No media' },
                        { id: 'image', label: 'Single Image', desc: 'Static photo' },
                        { id: 'gallery', label: 'Gallery', desc: 'Grid + Lightbox' },
                        { id: 'slider', label: 'Touch Slider', desc: 'Carousel' },
                        { id: 'video', label: 'Video Player', desc: 'MP4 / Showcase' },
                        { id: 'image_video_combo', label: 'Image + Video', desc: 'Dual combo' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setMediaType(item.id as any);
                            setUrlValidationError(null);
                          }}
                          className={`p-2 rounded-lg border text-left transition-all ${
                            mediaType === item.id
                              ? 'bg-brand-blue text-white border-brand-blue shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <div className="font-bold text-xs">{item.label}</div>
                          <div className={`text-[10px] ${mediaType === item.id ? 'text-blue-100' : 'text-slate-500'}`}>
                            {item.desc}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Single Image Settings */}
                  {mediaType === 'image' && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-semibold text-slate-700">Image Asset URL</label>
                          <button
                            type="button"
                            onClick={() => {
                              setMediaPickerTarget('media_image');
                              setIsMediaPickerOpen(true);
                            }}
                            className="text-xs font-bold text-brand-blue hover:underline flex items-center gap-1"
                          >
                            <ImageIcon className="w-3.5 h-3.5" /> Open Media Library
                          </button>
                        </div>
                        <input
                          type="text"
                          value={mediaImageUrl}
                          onChange={(e) => {
                            setMediaImageUrl(e.target.value);
                            setUrlValidationError(null);
                          }}
                          placeholder="/uploads/hero-presentation.webp or approved host"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Alt Text (Accessibility)</label>
                          <input
                            type="text"
                            value={mediaImageAlt}
                            onChange={(e) => setMediaImageAlt(e.target.value)}
                            placeholder="Descriptive image text"
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Caption (Optional)</label>
                          <input
                            type="text"
                            value={mediaImageCaption}
                            onChange={(e) => setMediaImageCaption(e.target.value)}
                            placeholder="Caption below image"
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Aspect Ratio</label>
                          <select
                            value={mediaAspectRatio}
                            onChange={(e) => setMediaAspectRatio(e.target.value as any)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="16/9">16:9 Widescreen</option>
                            <option value="4/3">4:3 Standard</option>
                            <option value="1/1">1:1 Square</option>
                            <option value="21/9">21:9 Ultra-Wide</option>
                            <option value="auto">Natural (Auto)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Corner Radius</label>
                          <select
                            value={mediaRoundedCorners}
                            onChange={(e) => setMediaRoundedCorners(e.target.value as any)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="none">Square (None)</option>
                            <option value="sm">Small</option>
                            <option value="md">Medium</option>
                            <option value="lg">Large</option>
                            <option value="xl">Extra Large (Rounded)</option>
                            <option value="2xl">2X Large</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Drop Shadow</label>
                          <select
                            value={mediaShadow}
                            onChange={(e) => setMediaShadow(e.target.value as any)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="none">None</option>
                            <option value="sm">Subtle (sm)</option>
                            <option value="md">Medium (md)</option>
                            <option value="lg">Large (lg)</option>
                            <option value="xl">Floating (xl)</option>
                            <option value="2xl">Deep (2xl)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Gallery & Slider Settings */}
                  {(mediaType === 'gallery' || mediaType === 'slider') && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">
                          {mediaType === 'gallery' ? 'Gallery Images (Grid + Lightbox)' : 'Slider / Carousel Items'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setGalleryItems((prev) => [...prev, { url: '', alt: '', caption: '' }]);
                          }}
                          className="px-2.5 py-1 rounded bg-brand-blue text-white text-xs font-bold hover:bg-brand-blueHover flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Image Slide
                        </button>
                      </div>

                      {galleryItems.length === 0 ? (
                        <div className="p-4 rounded-lg bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                          No images added yet. Click &quot;Add Image Slide&quot; to configure items.
                        </div>
                      ) : (
                        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                          {galleryItems.map((item, idx) => (
                            <div key={idx} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-slate-600">Item #{idx + 1}</span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMediaPickerTarget('gallery_item');
                                      setGalleryItemIndexToPick(idx);
                                      setIsMediaPickerOpen(true);
                                    }}
                                    className="text-[11px] font-semibold text-brand-blue hover:underline flex items-center gap-1"
                                  >
                                    <ImageIcon className="w-3 h-3" /> Pick Media
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setGalleryItems((prev) => prev.filter((_, i) => i !== idx));
                                    }}
                                    className="text-[11px] font-semibold text-rose-600 hover:underline flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3 h-3" /> Remove
                                  </button>
                                </div>
                              </div>
                              <input
                                type="text"
                                value={item.url}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setGalleryItems((prev) => {
                                    const u = [...prev];
                                    u[idx] = { ...u[idx], url: val };
                                    return u;
                                  });
                                  setUrlValidationError(null);
                                }}
                                placeholder="/uploads/slide-photo.webp or allowlisted URL"
                                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                              />
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={item.alt || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setGalleryItems((prev) => {
                                      const u = [...prev];
                                      u[idx] = { ...u[idx], alt: val };
                                      return u;
                                    });
                                  }}
                                  placeholder="Alt description"
                                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                                />
                                <input
                                  type="text"
                                  value={item.caption || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setGalleryItems((prev) => {
                                      const u = [...prev];
                                      u[idx] = { ...u[idx], caption: val };
                                      return u;
                                    });
                                  }}
                                  placeholder="Caption (optional)"
                                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Slider Specific Settings */}
                      {mediaType === 'slider' && (
                        <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                            <input
                              type="checkbox"
                              checked={sliderAutoplay}
                              onChange={(e) => setSliderAutoplay(e.target.checked)}
                              className="rounded text-brand-blue"
                            />
                            <span>Enable Autoplay</span>
                          </label>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Interval ({sliderIntervalMs / 1000}s)
                            </label>
                            <input
                              type="range"
                              min="2000"
                              max="10000"
                              step="500"
                              value={sliderIntervalMs}
                              onChange={(e) => setSliderIntervalMs(parseInt(e.target.value, 10))}
                              className="w-full accent-brand-blue"
                            />
                          </div>
                          <div className="flex items-center gap-4">
                            <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700">
                              <input
                                type="checkbox"
                                checked={sliderShowDots}
                                onChange={(e) => setSliderShowDots(e.target.checked)}
                                className="rounded text-brand-blue"
                              />
                              <span>Dots</span>
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700">
                              <input
                                type="checkbox"
                                checked={sliderShowArrows}
                                onChange={(e) => setSliderShowArrows(e.target.checked)}
                                className="rounded text-brand-blue"
                              />
                              <span>Arrows</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Video Player Settings */}
                  {mediaType === 'video' && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-semibold text-slate-700">Video File URL (MP4 / WebM)</label>
                          <button
                            type="button"
                            onClick={() => {
                              setMediaPickerTarget('media_video');
                              setIsMediaPickerOpen(true);
                            }}
                            className="text-xs font-bold text-brand-blue hover:underline flex items-center gap-1"
                          >
                            <Video className="w-3.5 h-3.5" /> Media Library
                          </button>
                        </div>
                        <input
                          type="text"
                          value={mediaVideoUrl}
                          onChange={(e) => {
                            setMediaVideoUrl(e.target.value);
                            setUrlValidationError(null);
                          }}
                          placeholder="/uploads/showcase-video.mp4 or allowlisted URL"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-[11px] font-semibold text-slate-600">Poster Image</label>
                            <button
                              type="button"
                              onClick={() => {
                                setMediaPickerTarget('media_video_poster');
                                setIsMediaPickerOpen(true);
                              }}
                              className="text-[11px] font-semibold text-brand-blue hover:underline"
                            >
                              Pick Poster
                            </button>
                          </div>
                          <input
                            type="text"
                            value={mediaVideoPosterUrl}
                            onChange={(e) => setMediaVideoPosterUrl(e.target.value)}
                            placeholder="/uploads/video-poster.webp"
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-mono"
                          />
                        </div>

                        <div className="flex items-center gap-4 pt-4">
                          <div className="flex-1">
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Aspect Ratio</label>
                            <select
                              value={mediaVideoAspectRatio}
                              onChange={(e) => setMediaVideoAspectRatio(e.target.value as any)}
                              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="16/9">16:9 Widescreen</option>
                              <option value="4/3">4:3 Standard</option>
                              <option value="21/9">21:9 Ultra-Wide</option>
                            </select>
                          </div>
                          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 mt-4">
                            <input
                              type="checkbox"
                              checked={mediaVideoControls}
                              onChange={(e) => setMediaVideoControls(e.target.checked)}
                              className="rounded text-brand-blue"
                            />
                            <span>Controls</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Image + Video Combo Settings */}
                  {mediaType === 'image_video_combo' && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-semibold text-slate-700">Primary Image URL</label>
                          <button
                            type="button"
                            onClick={() => {
                              setMediaPickerTarget('media_image');
                              setIsMediaPickerOpen(true);
                            }}
                            className="text-xs font-bold text-brand-blue hover:underline flex items-center gap-1"
                          >
                            <ImageIcon className="w-3.5 h-3.5" /> Media Library
                          </button>
                        </div>
                        <input
                          type="text"
                          value={mediaImageUrl}
                          onChange={(e) => {
                            setMediaImageUrl(e.target.value);
                            setUrlValidationError(null);
                          }}
                          placeholder="/uploads/combo-image.webp"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-semibold text-slate-700">Secondary Video / Media URL</label>
                          <button
                            type="button"
                            onClick={() => {
                              setMediaPickerTarget('media_combo_secondary');
                              setIsMediaPickerOpen(true);
                            }}
                            className="text-xs font-bold text-brand-blue hover:underline flex items-center gap-1"
                          >
                            <Video className="w-3.5 h-3.5" /> Media Library
                          </button>
                        </div>
                        <input
                          type="text"
                          value={mediaComboSecondaryUrl}
                          onChange={(e) => {
                            setMediaComboSecondaryUrl(e.target.value);
                            setUrlValidationError(null);
                          }}
                          placeholder="/uploads/combo-video.mp4"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Phase 4: Motion & Viewport Animations */}
                <div className="sm:col-span-2 border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div className="flex items-center space-x-2">
                      <div className="p-1.5 bg-blue-100 text-brand-blue rounded-lg">
                        <Zap className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Motion & Viewport Animations (Phase 4)
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Configure entrance transitions, scroll triggers, and timing. WCAG reduced-motion compliant.
                        </p>
                      </div>
                    </div>
                    {motionAnimation !== 'none' ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-brand-blue">
                        Active: {motionAnimation}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-200 text-slate-600">
                        None (Static Baseline)
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Entrance Animation
                    </label>
                    <select
                      value={motionAnimation}
                      onChange={(e) => setMotionAnimation(e.target.value as MotionAnimation)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="none">None — Untouched Static Rendering (Default)</option>
                      <option value="fade_in">Fade In (Opacity 0 → 1)</option>
                      <option value="slide_up">Slide Up (Translate Y +30px → 0)</option>
                      <option value="slide_down">Slide Down (Translate Y -30px → 0)</option>
                      <option value="slide_left">Slide Left (Translate X +30px → 0)</option>
                      <option value="slide_right">Slide Right (Translate X -30px → 0)</option>
                      <option value="zoom_in">Zoom In (Scale 0.95 → 1.0)</option>
                      <option value="zoom_out">Zoom Out (Scale 1.05 → 1.0)</option>
                      <option value="reveal">Scale & Reveal (Translate + Scale)</option>
                      <option value="stagger_children">Stagger Children (Cascading Cascade)</option>
                    </select>
                  </div>

                  {motionAnimation !== 'none' && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Duration: {motionDurationMs}ms
                          </label>
                          <input
                            type="range"
                            min={200}
                            max={2000}
                            step={50}
                            value={motionDurationMs}
                            onChange={(e) => setMotionDurationMs(parseInt(e.target.value, 10))}
                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand-blue"
                          />
                          <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                            <span>200ms (Fast)</span>
                            <span>2000ms (Slow)</span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Delay: {motionDelayMs}ms
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={2000}
                            step={50}
                            value={motionDelayMs}
                            onChange={(e) => setMotionDelayMs(parseInt(e.target.value, 10))}
                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand-blue"
                          />
                          <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                            <span>0ms (Immediate)</span>
                            <span>2000ms</span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Easing Function
                          </label>
                          <select
                            value={motionEasing}
                            onChange={(e) => setMotionEasing(e.target.value as any)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="ease">Ease (Smooth standard)</option>
                            <option value="linear">Linear (Constant speed)</option>
                            <option value="ease-in">Ease In (Accelerating)</option>
                            <option value="ease-out">Ease Out (Decelerating)</option>
                            <option value="ease-in-out">Ease In-Out (Natural)</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Trigger Mode
                          </label>
                          <select
                            value={motionTrigger}
                            onChange={(e) => setMotionTrigger(e.target.value as any)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="viewport">Viewport (Scroll into view via IntersectionObserver)</option>
                            <option value="load">Load (Animate immediately on page mount)</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-2 pt-5">
                          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                            <input
                              type="checkbox"
                              checked={motionOnce}
                              onChange={(e) => setMotionOnce(e.target.checked)}
                              className="rounded text-brand-blue"
                            />
                            <span>Animate once only (Disconnect observer after trigger)</span>
                          </label>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-500 bg-blue-50/70 p-2 rounded border border-blue-100">
                        <strong>Accessibility Note:</strong> Respects <code>@media (prefers-reduced-motion: reduce)</code>. Animations are automatically suppressed with instant opacity for users with motion sensitivity.
                      </div>
                    </div>
                  )}
                </div>

                {/* Phase 4: Custom Section Styling */}
                <div className="sm:col-span-2 border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div className="flex items-center space-x-2">
                      <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
                        <Paintbrush className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Custom Section Styling (Phase 4)
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Configure scoped padding, borders, typography colors, and sanitized utility classes.
                        </p>
                      </div>
                    </div>
                    {stylingTheme !== 'default' || stylingBorderRadius !== 'none' || stylingCustomClasses ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-700">
                        Customized
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-200 text-slate-600">
                        Default Clean
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Vertical Padding
                      </label>
                      <select
                        value={stylingPaddingY}
                        onChange={(e) => setStylingPaddingY(e.target.value as any)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="none">None (py-0)</option>
                        <option value="sm">Compact (py-4)</option>
                        <option value="md">Standard (py-8 / Default)</option>
                        <option value="lg">Generous (py-16)</option>
                        <option value="xl">Maximum (py-24)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Horizontal Padding
                      </label>
                      <select
                        value={stylingPaddingX}
                        onChange={(e) => setStylingPaddingX(e.target.value as any)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="none">None (px-0)</option>
                        <option value="sm">Compact (px-4)</option>
                        <option value="md">Standard (px-6 / Default)</option>
                        <option value="lg">Generous (px-12)</option>
                        <option value="xl">Maximum (px-16)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Border Radius
                      </label>
                      <select
                        value={stylingBorderRadius}
                        onChange={(e) => setStylingBorderRadius(e.target.value as any)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="none">None (Square / Default)</option>
                        <option value="sm">Small (rounded-sm)</option>
                        <option value="md">Medium (rounded-md)</option>
                        <option value="lg">Large (rounded-lg)</option>
                        <option value="xl">Extra Large (rounded-xl)</option>
                        <option value="2xl">2X Large (rounded-2xl)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Theme Accent
                      </label>
                      <select
                        value={stylingTheme}
                        onChange={(e) => setStylingTheme(e.target.value as any)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="default">Default Corporate Palette</option>
                        <option value="light">Light Card Accent</option>
                        <option value="dark">Dark Card Accent</option>
                        <option value="custom">Custom Color Palette</option>
                      </select>
                    </div>
                  </div>

                  {stylingTheme === 'custom' && (
                    <div className="p-3 bg-white rounded-lg border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Heading Color Hex
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={stylingHeadingColor || '#004B7A'}
                            onChange={(e) => setStylingHeadingColor(e.target.value)}
                            className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={stylingHeadingColor}
                            onChange={(e) => setStylingHeadingColor(e.target.value)}
                            placeholder="#004B7A"
                            className="flex-1 px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-mono uppercase"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Body Color Hex
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={stylingBodyColor || '#475569'}
                            onChange={(e) => setStylingBodyColor(e.target.value)}
                            className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={stylingBodyColor}
                            onChange={(e) => setStylingBodyColor(e.target.value)}
                            placeholder="#475569"
                            className="flex-1 px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-mono uppercase"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Sanitized Utility Classes
                    </label>
                    <input
                      type="text"
                      value={stylingCustomClasses}
                      onChange={(e) => setStylingCustomClasses(e.target.value)}
                      placeholder="e.g. shadow-lg border border-slate-200/50 backdrop-blur-sm"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#00D4B2]"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Allowed prefixes: <code>border-</code>, <code>shadow-</code>, <code>rounded-</code>, <code>opacity-</code>, <code>tracking-</code>, <code>font-</code>, <code>backdrop-blur-</code>. Dangerous tokens (<code>fixed</code>, <code>absolute</code>, <code>z-</code>, arbitrary CSS) are stripped automatically.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Primary CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={editPrimaryCtaLabel}
                    onChange={(e) => setEditPrimaryCtaLabel(e.target.value)}
                    placeholder="e.g. Schedule Consultation"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Primary CTA Button URL
                  </label>
                  <input
                    type="text"
                    value={editPrimaryCtaUrl}
                    onChange={(e) => setEditPrimaryCtaUrl(e.target.value)}
                    placeholder="e.g. /contact or #services"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Secondary CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={editSecondaryCtaLabel}
                    onChange={(e) => setEditSecondaryCtaLabel(e.target.value)}
                    placeholder="e.g. Explore Portfolio"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Secondary CTA Button URL
                  </label>
                  <input
                    type="text"
                    value={editSecondaryCtaUrl}
                    onChange={(e) => setEditSecondaryCtaUrl(e.target.value)}
                    placeholder="e.g. /portfolio"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={editDisplayOrder}
                    onChange={(e) => setEditDisplayOrder(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Section Visibility
                  </label>
                  <select
                    value={editIsVisible}
                    onChange={(e) => setEditIsVisible(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00D4B2] focus:border-transparent"
                  >
                    <option value={1}>Visible on Public Site</option>
                    <option value={0}>Hidden / Inactive</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 rounded-b-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                {selectedSection.has_unpublished_changes === 1 && (
                  <button
                    onClick={handleDiscard}
                    disabled={actionLoading}
                    className="inline-flex items-center space-x-1.5 px-3 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                    <span>Discard Draft</span>
                  </button>
                )}
                <a
                  href={`/api/admin/preview?slug=${selectedSection.page_slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1 px-3 py-2 text-amber-700 hover:text-amber-800 text-xs font-semibold"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Page</span>
                </a>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setSelectedSection(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-colors"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={actionLoading}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>

                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={actionLoading || userRole !== 'super_admin'}
                  title={userRole !== 'super_admin' ? 'SUPER_ADMIN role required to publish' : ''}
                  className={`inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-semibold shadow-sm transition-colors ${
                    userRole === 'super_admin'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Publish to Live</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Revision History & Rollback Modal */}
      {historySection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col my-8">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80 rounded-t-2xl">
              <div>
                <div className="flex items-center space-x-2">
                  <History className="w-5 h-5 text-[#0A2540]" />
                  <h3 className="text-base font-bold text-slate-900">
                    Revision History & Rollback: {historySection.section_key}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Historical snapshots archived upon each publish action. Rollback atomically restores both live published content and current working draft.
                </p>
              </div>
              <button
                onClick={() => setHistorySection(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-sm">
              {historyLoading ? (
                <div className="text-center py-8 text-slate-500 text-xs">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#00D4B2]" />
                  Retrieving revision log...
                </div>
              ) : revisions.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-sm">
                  <p>No historical revisions found for this section.</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Revisions are automatically captured when an administrator publishes changes.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {revisions.map((rev) => {
                    let snapshotData: any = {};
                    try {
                      snapshotData = JSON.parse(rev.data_snapshot);
                    } catch {}

                    const isTarget = rollbackTarget?.id === rev.id;

                    return (
                      <div
                        key={rev.id}
                        className={`p-4 rounded-xl border transition-all ${
                          isTarget
                            ? 'border-red-400 bg-red-50/50 shadow-sm ring-2 ring-red-200'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono text-xs font-bold bg-[#0A2540] text-white px-2 py-0.5 rounded">
                              v{rev.version_number}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                rev.reason === 'MANUAL_PUBLISH'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {rev.reason}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500">
                            {new Date(rev.created_at).toLocaleString()}
                          </span>
                        </div>

                        <div className="mt-2 text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100 font-sans">
                          <div className="font-semibold text-slate-900">
                            Heading: {snapshotData.heading || 'N/A'}
                          </div>
                          {snapshotData.subheading && (
                            <div className="text-slate-500 mt-0.5">
                              Subheading: {snapshotData.subheading}
                            </div>
                          )}
                          <div className="text-[11px] text-slate-400 mt-1">
                            Changed By: {rev.changed_by_name || `Admin #${rev.changed_by}`}
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-end">
                          {isTarget ? (
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-bold text-red-700">Confirm Rollback?</span>
                              <button
                                onClick={handleExecuteRollback}
                                disabled={rollbackLoading || userRole !== 'super_admin'}
                                className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-semibold shadow-sm transition-colors"
                              >
                                {rollbackLoading ? 'Restoring...' : 'Yes, Restore Version'}
                              </button>
                              <button
                                onClick={() => setRollbackTarget(null)}
                                className="px-2 py-1 text-slate-500 hover:text-slate-700 text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setRollbackTarget(rev)}
                              disabled={userRole !== 'super_admin'}
                              className={`inline-flex items-center space-x-1 px-3 py-1 text-xs font-semibold rounded border transition-colors ${
                                userRole === 'super_admin'
                                  ? 'border-slate-300 hover:border-red-400 hover:text-red-700 text-slate-700 bg-white'
                                  : 'border-slate-200 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Rollback to v{rev.version_number}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 rounded-b-2xl flex justify-end">
              <button
                type="button"
                onClick={() => setHistorySection(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-colors"
              >
                Close History
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reusable Media Picker Modal */}
      <MediaPickerModal
        isOpen={isMediaPickerOpen}
        onClose={() => setIsMediaPickerOpen(false)}
        onSelect={(url) => {
          if (mediaPickerTarget === 'video') {
            setBgVideoUrl(url);
          } else if (mediaPickerTarget === 'video_poster') {
            setBgVideoPosterUrl(url);
          } else if (mediaPickerTarget === 'media_image') {
            setMediaImageUrl(url);
          } else if (mediaPickerTarget === 'media_video') {
            setMediaVideoUrl(url);
          } else if (mediaPickerTarget === 'media_video_poster') {
            setMediaVideoPosterUrl(url);
          } else if (mediaPickerTarget === 'media_combo_secondary') {
            setMediaComboSecondaryUrl(url);
          } else if (mediaPickerTarget === 'gallery_item' && galleryItemIndexToPick !== null) {
            setGalleryItems((prev) => {
              const updated = [...prev];
              if (updated[galleryItemIndexToPick]) {
                updated[galleryItemIndexToPick] = { ...updated[galleryItemIndexToPick], url };
              }
              return updated;
            });
          } else {
            setBgImageUrl(url);
          }
          setUrlValidationError(null);
          setIsMediaPickerOpen(false);
        }}
        title="Select Media Asset for Section"
      />
    </div>
  );
}
