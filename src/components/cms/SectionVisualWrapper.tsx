'use client';

import React from 'react';
import {
  VisualCustomizationConfig,
  parseVisualConfig,
  sanitizeCustomClasses,
} from '@/lib/cms/visualConfig';
import { SectionMediaRenderer } from './SectionMediaRenderer';

export interface SectionVisualWrapperProps {
  customStyles?: string | null;
  config?: VisualCustomizationConfig | null;
  children: React.ReactNode;
  className?: string;
}

const KEYFRAME_CSS = `
@keyframes nexiFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes nexiSlideUp {
  from { opacity: 0; transform: translate3d(0, 30px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes nexiSlideDown {
  from { opacity: 0; transform: translate3d(0, -30px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes nexiSlideLeft {
  from { opacity: 0; transform: translate3d(30px, 0, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes nexiSlideRight {
  from { opacity: 0; transform: translate3d(-30px, 0, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes nexiZoomIn {
  from { opacity: 0; transform: scale3d(0.95, 0.95, 1); }
  to { opacity: 1; transform: scale3d(1, 1, 1); }
}
@keyframes nexiZoomOut {
  from { opacity: 0; transform: scale3d(1.05, 1.05, 1); }
  to { opacity: 1; transform: scale3d(1, 1, 1); }
}
@keyframes nexiReveal {
  from { opacity: 0; transform: translate3d(0, 20px, 0) scale(0.98); }
  to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes nexiStaggerChild {
  from { opacity: 0; transform: translate3d(0, 15px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}

@media (prefers-reduced-motion: reduce) {
  .nexi-motion-animated,
  .nexi-motion-animated *,
  .nexi-stagger,
  .nexi-stagger * {
    animation: none !important;
    transition: none !important;
    transform: none !important;
    opacity: 1 !important;
  }
}

.nexi-stagger > * {
  opacity: 0;
  animation: nexiStaggerChild 500ms ease forwards;
}
.nexi-stagger > *:nth-child(1) { animation-delay: 100ms; }
.nexi-stagger > *:nth-child(2) { animation-delay: 200ms; }
.nexi-stagger > *:nth-child(3) { animation-delay: 300ms; }
.nexi-stagger > *:nth-child(4) { animation-delay: 400ms; }
.nexi-stagger > *:nth-child(5) { animation-delay: 500ms; }
.nexi-stagger > *:nth-child(6) { animation-delay: 600ms; }

.nexi-custom-colors h1,
.nexi-custom-colors h2,
.nexi-custom-colors h3,
.nexi-custom-colors h4,
.nexi-custom-colors h5,
.nexi-custom-colors h6 {
  color: var(--nexi-heading-color, inherit) !important;
}
.nexi-custom-colors p,
.nexi-custom-colors span {
  color: var(--nexi-body-color, inherit);
}
`;

export const SectionVisualWrapper: React.FC<SectionVisualWrapperProps> = ({
  customStyles,
  config: providedConfig,
  children,
  className = '',
}) => {
  const config = providedConfig || (customStyles ? parseVisualConfig(customStyles) : null);

  const variant = config?.layout?.variant || 'existing';
  const hasMedia = !!config?.media && config.media.type !== 'none';
  const motion = config?.motion;
  const styling = config?.styling;

  const animation = motion?.animation || 'none';
  const trigger = motion?.trigger || 'viewport';
  const durationMs = motion?.durationMs ?? 600;
  const delayMs = motion?.delayMs ?? 0;
  const easing = motion?.easing || 'ease';
  const once = motion?.once !== false;

  const paddingYClass =
    styling?.paddingY === 'none'
      ? 'py-0'
      : styling?.paddingY === 'sm'
      ? 'py-4'
      : styling?.paddingY === 'lg'
      ? 'py-16'
      : styling?.paddingY === 'xl'
      ? 'py-24'
      : '';

  const paddingXClass =
    styling?.paddingX === 'none'
      ? 'px-0'
      : styling?.paddingX === 'sm'
      ? 'px-4'
      : styling?.paddingX === 'lg'
      ? 'px-12'
      : styling?.paddingX === 'xl'
      ? 'px-16'
      : '';

  const borderRadiusClass =
    styling?.borderRadius === 'sm'
      ? 'rounded-sm'
      : styling?.borderRadius === 'md'
      ? 'rounded-md'
      : styling?.borderRadius === 'lg'
      ? 'rounded-lg'
      : styling?.borderRadius === 'xl'
      ? 'rounded-xl'
      : styling?.borderRadius === '2xl'
      ? 'rounded-2xl'
      : '';

  const themeClass =
    styling?.theme === 'light'
      ? 'text-slate-900 bg-white/5'
      : styling?.theme === 'dark'
      ? 'text-white bg-slate-900/10'
      : styling?.theme === 'custom'
      ? 'nexi-custom-colors'
      : '';

  const customClasses = styling?.customClasses ? sanitizeCustomClasses(styling.customClasses) : '';
  const hasCustomHeadingColor = !!styling?.headingColorHex;
  const hasCustomBodyColor = !!styling?.bodyColorHex;

  // Invariant: If default untouched layout with no media, no animation, and default styling, render pure children (0 DOM overhead)
  const isDefaultMotion = animation === 'none';
  const isDefaultStyling =
    !paddingYClass &&
    !paddingXClass &&
    !borderRadiusClass &&
    !themeClass &&
    !customClasses &&
    !hasCustomHeadingColor &&
    !hasCustomBodyColor;

  if (variant === 'existing' && !hasMedia && isDefaultMotion && isDefaultStyling) {
    return <>{children}</>;
  }

  // Animation visibility state
  const [isVisible, setIsVisible] = React.useState<boolean>(() => {
    if (isDefaultMotion || trigger === 'load') return true;
    return false;
  });

  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isDefaultMotion || trigger === 'load') {
      setIsVisible(true);
      return;
    }

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            if (once) {
              observer.disconnect();
            }
          } else if (!once) {
            setIsVisible(false);
          }
        });
      },
      { threshold: 0.15 }
    );

    const el = containerRef.current;
    if (el) {
      observer.observe(el);
    }

    return () => {
      observer.disconnect();
    };
  }, [animation, trigger, once, isDefaultMotion]);

  const verticalAlign = config?.layout?.verticalAlignment || 'center';
  const getAlignClass = () => {
    switch (verticalAlign) {
      case 'top':
        return 'items-start';
      case 'bottom':
        return 'items-end';
      case 'center':
      default:
        return 'items-center';
    }
  };

  const maxWidth = config?.layout?.containerMaxWidth || 'default';
  const getMaxWidthClass = () => {
    switch (maxWidth) {
      case 'narrow':
        return 'max-w-3xl mx-auto';
      case 'standard':
        return 'max-w-5xl mx-auto';
      case 'wide':
        return 'max-w-7xl mx-auto';
      case 'full':
        return 'w-full';
      case 'default':
      default:
        return 'w-full';
    }
  };

  const reverseOnMobile = !!config?.layout?.reverseOnMobile;
  const alignClass = getAlignClass();
  const maxWidthClass = getMaxWidthClass();

  // Animation inline style calculation
  const getAnimationKeyframeName = () => {
    switch (animation) {
      case 'fade_in':
        return 'nexiFadeIn';
      case 'slide_up':
        return 'nexiSlideUp';
      case 'slide_down':
        return 'nexiSlideDown';
      case 'slide_left':
        return 'nexiSlideLeft';
      case 'slide_right':
        return 'nexiSlideRight';
      case 'zoom_in':
        return 'nexiZoomIn';
      case 'zoom_out':
        return 'nexiZoomOut';
      case 'reveal':
        return 'nexiReveal';
      case 'stagger_children':
        return 'nexiStagger';
      default:
        return '';
    }
  };

  const getEasingValue = () => {
    switch (easing) {
      case 'linear':
        return 'linear';
      case 'ease-in':
        return 'cubic-bezier(0.4, 0, 1, 1)';
      case 'ease-out':
        return 'cubic-bezier(0, 0, 0.2, 1)';
      case 'ease-in-out':
        return 'cubic-bezier(0.4, 0, 0.2, 1)';
      case 'ease':
      default:
        return 'ease';
    }
  };

  const keyframeName = getAnimationKeyframeName();
  const easingVal = getEasingValue();

  const containerInlineStyle: React.CSSProperties = {};
  if (hasCustomHeadingColor) {
    (containerInlineStyle as any)['--nexi-heading-color'] = styling!.headingColorHex;
  }
  if (hasCustomBodyColor) {
    (containerInlineStyle as any)['--nexi-body-color'] = styling!.bodyColorHex;
  }

  let motionClass = '';
  if (!isDefaultMotion) {
    if (animation === 'stagger_children') {
      if (isVisible) {
        motionClass = 'nexi-stagger';
      } else {
        containerInlineStyle.opacity = 0;
      }
    } else if (keyframeName) {
      if (isVisible) {
        motionClass = 'nexi-motion-animated';
        containerInlineStyle.animation = `${keyframeName} ${durationMs}ms ${easingVal} ${delayMs}ms forwards`;
      } else {
        containerInlineStyle.opacity = 0;
      }
    }
  }

  // Helper to render the layout structure
  const renderLayout = () => {
    if (variant === 'existing') {
      if (hasMedia) {
        return (
          <div className={`${maxWidthClass} space-y-8 ${className}`}>
            {children}
            <SectionMediaRenderer config={config!.media} />
          </div>
        );
      }
      return <div className={`${maxWidthClass} ${className}`}>{children}</div>;
    }

    // Layout 1: Content Left, Media Right
    if (variant === 'content_left_media_right') {
      return (
        <div
          className={`${maxWidthClass} grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 ${alignClass} ${className}`}
          data-testid="layout-content-left-media-right"
        >
          <div className={`w-full ${reverseOnMobile ? 'order-2 lg:order-1' : 'order-1'}`}>
            {children}
          </div>
          {hasMedia && (
            <div className={`w-full ${reverseOnMobile ? 'order-1 lg:order-2' : 'order-2'}`}>
              <SectionMediaRenderer config={config!.media} />
            </div>
          )}
        </div>
      );
    }

    // Layout 2: Content Right, Media Left
    if (variant === 'content_right_media_left') {
      return (
        <div
          className={`${maxWidthClass} grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 ${alignClass} ${className}`}
          data-testid="layout-content-right-media-left"
        >
          {hasMedia && (
            <div className={`w-full ${reverseOnMobile ? 'order-2 lg:order-1' : 'order-1'}`}>
              <SectionMediaRenderer config={config!.media} />
            </div>
          )}
          <div className={`w-full ${reverseOnMobile ? 'order-1 lg:order-2' : 'order-2'}`}>
            {children}
          </div>
        </div>
      );
    }

    // Layout 3: Content Above, Media Below
    if (variant === 'content_above_media_below') {
      return (
        <div
          className={`${maxWidthClass} flex flex-col gap-8 lg:gap-10 ${className}`}
          data-testid="layout-content-above-media-below"
        >
          <div className="w-full">{children}</div>
          {hasMedia && (
            <div className="w-full">
              <SectionMediaRenderer config={config!.media} />
            </div>
          )}
        </div>
      );
    }

    // Layout 4: Media Above, Content Below
    if (variant === 'media_above_content_below') {
      return (
        <div
          className={`${maxWidthClass} flex flex-col gap-8 lg:gap-10 ${className}`}
          data-testid="layout-media-above-content-below"
        >
          {hasMedia && (
            <div className="w-full">
              <SectionMediaRenderer config={config!.media} />
            </div>
          )}
          <div className="w-full">{children}</div>
        </div>
      );
    }

    // Layout 5: Media Background with Content Overlay (Card style)
    if (variant === 'media_background_content_overlay') {
      return (
        <div
          className={`${maxWidthClass} relative overflow-hidden rounded-2xl shadow-xl ${className}`}
          data-testid="layout-media-background-content-overlay"
        >
          {hasMedia && (
            <div className="absolute inset-0 z-0">
              <SectionMediaRenderer
                config={config!.media}
                className="w-full h-full object-cover pointer-events-none"
              />
            </div>
          )}
          <div className="relative z-10 p-6 md:p-10 lg:p-12 bg-slate-900/85 backdrop-blur-md rounded-2xl">
            {children}
          </div>
        </div>
      );
    }

    // Layout 6: Split 50/50
    if (variant === 'split_50_50') {
      return (
        <div
          className={`${maxWidthClass} grid grid-cols-1 md:grid-cols-2 gap-8 ${alignClass} ${className}`}
          data-testid="layout-split-50-50"
        >
          <div className={`w-full ${reverseOnMobile ? 'order-2 md:order-1' : 'order-1'}`}>
            {children}
          </div>
          {hasMedia && (
            <div className={`w-full ${reverseOnMobile ? 'order-1 md:order-2' : 'order-2'}`}>
              <SectionMediaRenderer config={config!.media} />
            </div>
          )}
        </div>
      );
    }

    // Layout 7: Split 60/40 (Content 60%, Media 40%)
    if (variant === 'split_60_40') {
      return (
        <div
          className={`${maxWidthClass} grid grid-cols-1 lg:grid-cols-12 gap-8 ${alignClass} ${className}`}
          data-testid="layout-split-60-40"
        >
          <div className={`w-full lg:col-span-7 ${reverseOnMobile ? 'order-2 lg:order-1' : 'order-1'}`}>
            {children}
          </div>
          {hasMedia && (
            <div className={`w-full lg:col-span-5 ${reverseOnMobile ? 'order-1 lg:order-2' : 'order-2'}`}>
              <SectionMediaRenderer config={config!.media} />
            </div>
          )}
        </div>
      );
    }

    // Layout 8: Split 40/60 (Media 40%, Content 60%)
    if (variant === 'split_40_60') {
      return (
        <div
          className={`${maxWidthClass} grid grid-cols-1 lg:grid-cols-12 gap-8 ${alignClass} ${className}`}
          data-testid="layout-split-40-60"
        >
          {hasMedia && (
            <div className={`w-full lg:col-span-5 ${reverseOnMobile ? 'order-2 lg:order-1' : 'order-1'}`}>
              <SectionMediaRenderer config={config!.media} />
            </div>
          )}
          <div className={`w-full lg:col-span-7 ${reverseOnMobile ? 'order-1 lg:order-2' : 'order-2'}`}>
            {children}
          </div>
        </div>
      );
    }

    // Layout 9: Card Grid
    if (variant === 'card_grid') {
      return (
        <div
          className={`${maxWidthClass} grid grid-cols-1 md:grid-cols-2 gap-6 ${alignClass} ${className}`}
          data-testid="layout-card-grid"
        >
          <div className={`p-6 rounded-2xl bg-white/5 border border-white/10 shadow-lg ${reverseOnMobile ? 'order-2 md:order-1' : 'order-1'}`}>
            {children}
          </div>
          {hasMedia && (
            <div className={`p-6 rounded-2xl bg-white/5 border border-white/10 shadow-lg ${reverseOnMobile ? 'order-1 md:order-2' : 'order-2'}`}>
              <SectionMediaRenderer config={config!.media} />
            </div>
          )}
        </div>
      );
    }

    // Layout 10: Full Width Banner
    if (variant === 'full_width_banner') {
      return (
        <div
          className={`${maxWidthClass} w-full space-y-8 text-center flex flex-col items-center ${className}`}
          data-testid="layout-full-width-banner"
        >
          <div className="w-full max-w-4xl mx-auto">{children}</div>
          {hasMedia && (
            <div className="w-full max-w-5xl mx-auto">
              <SectionMediaRenderer config={config!.media} />
            </div>
          )}
        </div>
      );
    }

    // Layout 11: Compact Row
    if (variant === 'compact_row') {
      return (
        <div
          className={`${maxWidthClass} flex flex-col md:flex-row ${alignClass} justify-between gap-6 p-4 rounded-xl bg-white/[0.02] border border-white/5 ${className}`}
          data-testid="layout-compact-row"
        >
          <div className={`flex-1 ${reverseOnMobile ? 'order-2 md:order-1' : 'order-1'}`}>
            {children}
          </div>
          {hasMedia && (
            <div className={`w-full md:w-auto md:max-w-md ${reverseOnMobile ? 'order-1 md:order-2' : 'order-2'}`}>
              <SectionMediaRenderer config={config!.media} />
            </div>
          )}
        </div>
      );
    }

    // Fallback
    return (
      <div className={`${maxWidthClass} ${className}`}>
        {children}
        {hasMedia && <SectionMediaRenderer config={config!.media} />}
      </div>
    );
  };

  const stylingClassNames = [
    paddingYClass,
    paddingXClass,
    borderRadiusClass,
    themeClass,
    customClasses,
    motionClass,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: KEYFRAME_CSS }} />
      <div
        ref={containerRef}
        className={`section-visual-container transition-all ${stylingClassNames}`}
        style={containerInlineStyle}
        data-testid="section-visual-wrapper"
        data-motion-animation={animation}
        data-motion-trigger={trigger}
        data-styling-theme={styling?.theme || 'default'}
      >
        {renderLayout()}
      </div>
    </>
  );
};
