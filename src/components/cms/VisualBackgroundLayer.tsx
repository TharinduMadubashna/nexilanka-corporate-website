'use client';

import React from 'react';
import {
  Phase2VisualConfig,
  parsePhase2VisualConfig,
} from '@/lib/cms/visualConfig';

export interface VisualBackgroundLayerProps {
  customStyles?: string | null;
  config?: Phase2VisualConfig | null;
  className?: string;
}

export const VisualBackgroundLayer: React.FC<VisualBackgroundLayerProps> = ({
  customStyles,
  config: passedConfig,
  className = '',
}) => {
  const config = passedConfig || parsePhase2VisualConfig(customStyles);
  const bg = config.background;
  const overlay = config.overlay;

  // Zero DOM injection if default original with no overlay
  if ((!bg || bg.type === 'original') && (!overlay || !overlay.enabled)) {
    return null;
  }

  const renderBackgroundElement = () => {
    if (!bg || bg.type === 'original') return null;

    if (bg.type === 'image' && bg.imageUrl) {
      return (
        <div
          data-testid="visual-bg-image"
          className="absolute inset-0 w-full h-full"
          style={{
            backgroundImage: `url(${bg.imageUrl})`,
            backgroundSize: bg.imageSize || 'cover',
            backgroundPosition: bg.imagePosition || 'center',
            backgroundRepeat: bg.imageRepeat || 'no-repeat',
            backgroundAttachment: bg.imageAttachment === 'fixed' ? 'fixed' : 'scroll',
          }}
        />
      );
    }

    if (bg.type === 'video' && bg.videoUrl) {
      return (
        <>
          {bg.videoPosterUrl && (
            <div
              data-testid="visual-bg-video-poster"
              className="absolute inset-0 w-full h-full hidden motion-reduce:block"
              style={{
                backgroundImage: `url(${bg.videoPosterUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />
          )}
          <video
            data-testid="visual-bg-video"
            src={bg.videoUrl}
            poster={bg.videoPosterUrl}
            autoPlay={bg.videoAutoplay !== false}
            muted={true}
            loop={bg.videoLoop !== false}
            playsInline={true}
            className="absolute inset-0 w-full h-full object-cover motion-reduce:hidden"
          />
        </>
      );
    }

    if (bg.type === 'color' && bg.colorHex) {
      return (
        <div
          data-testid="visual-bg-color"
          className="absolute inset-0 w-full h-full"
          style={{ backgroundColor: bg.colorHex }}
        />
      );
    }

    if (bg.type === 'gradient') {
      const from = bg.gradientFrom || '#004B7A';
      const to = bg.gradientTo || '#0B132B';
      const via = bg.gradientVia ? `, ${bg.gradientVia}` : '';

      let gradientCss = `linear-gradient(to bottom right, ${from}${via}, ${to})`;
      if (bg.gradientDirection === 'to-r') {
        gradientCss = `linear-gradient(to right, ${from}${via}, ${to})`;
      } else if (bg.gradientDirection === 'to-b') {
        gradientCss = `linear-gradient(to bottom, ${from}${via}, ${to})`;
      } else if (bg.gradientDirection === 'to-tr') {
        gradientCss = `linear-gradient(to top right, ${from}${via}, ${to})`;
      } else if (bg.gradientDirection === 'radial') {
        gradientCss = `radial-gradient(circle at center, ${from}${via}, ${to})`;
      }

      return (
        <div
          data-testid="visual-bg-gradient"
          className="absolute inset-0 w-full h-full"
          style={{ background: gradientCss }}
        />
      );
    }

    return null;
  };

  const renderOverlayElement = () => {
    if (!overlay || !overlay.enabled) return null;

    const opacity = (overlay.opacity ?? 50) / 100;
    const blendMode = (overlay.blendMode || 'normal') as any;

    if (overlay.type === 'gradient') {
      const from = overlay.gradientFrom || '#000000';
      const to = overlay.gradientTo || '#004B7A';
      return (
        <div
          data-testid="visual-bg-overlay"
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{
            background: `linear-gradient(to bottom, ${from}, ${to})`,
            opacity,
            mixBlendMode: blendMode,
          }}
        />
      );
    }

    return (
      <div
        data-testid="visual-bg-overlay"
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{
          backgroundColor: overlay.colorHex || '#000000',
          opacity,
          mixBlendMode: blendMode,
        }}
      />
    );
  };

  return (
    <div
      data-testid="visual-background-layer"
      className={`absolute inset-0 z-0 overflow-hidden pointer-events-none ${className}`}
      aria-hidden="true"
    >
      {renderBackgroundElement()}
      {renderOverlayElement()}
    </div>
  );
};
