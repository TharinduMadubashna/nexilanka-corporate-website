'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  MediaConfig,
  MediaItem,
} from '@/lib/cms/visualConfig';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Play,
  Pause,
  ImageIcon,
  Video as VideoIcon,
} from 'lucide-react';

export interface SectionMediaRendererProps {
  config?: MediaConfig | null;
  className?: string;
}

export const SectionMediaRenderer: React.FC<SectionMediaRendererProps> = ({
  config,
  className = '',
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (!config || config.type === 'none') {
    return null;
  }

  const getAspectClass = (ratio?: string) => {
    switch (ratio) {
      case '16/9':
        return 'aspect-video';
      case '4/3':
        return 'aspect-[4/3]';
      case '1/1':
        return 'aspect-square';
      case '21/9':
        return 'aspect-[21/9]';
      default:
        return 'aspect-auto';
    }
  };

  const getRoundedClass = (rounded?: string) => {
    switch (rounded) {
      case 'none':
        return 'rounded-none';
      case 'sm':
        return 'rounded-sm';
      case 'md':
        return 'rounded-md';
      case 'lg':
        return 'rounded-lg';
      case 'xl':
        return 'rounded-xl';
      case '2xl':
        return 'rounded-2xl';
      default:
        return 'rounded-xl';
    }
  };

  const getShadowClass = (shadow?: string) => {
    switch (shadow) {
      case 'none':
        return 'shadow-none';
      case 'sm':
        return 'shadow-sm';
      case 'md':
        return 'shadow-md';
      case 'lg':
        return 'shadow-lg';
      case 'xl':
        return 'shadow-xl';
      case '2xl':
        return 'shadow-2xl';
      default:
        return 'shadow-md';
    }
  };

  // --- 1. SINGLE IMAGE PRESENTATION ---
  if (config.type === 'image' && config.imageUrl) {
    return (
      <div
        data-testid="section-media-image"
        className={`relative overflow-hidden w-full ${getAspectClass(config.aspectRatio)} ${getRoundedClass(
          config.roundedCorners
        )} ${getShadowClass(config.shadow)} ${className}`}
      >
        <img
          src={config.imageUrl}
          alt={config.imageAlt || 'Section media image'}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover"
        />
        {config.imageCaption && (
          <div className="absolute bottom-0 inset-x-0 bg-black/60 backdrop-blur-xs p-2.5 text-xs text-white text-center">
            {config.imageCaption}
          </div>
        )}
      </div>
    );
  }

  // --- 2. GALLERY PRESENTATION (GRID WITH LIGHTBOX) ---
  if (config.type === 'gallery' && config.galleryItems && config.galleryItems.length > 0) {
    const items = config.galleryItems;
    return (
      <div data-testid="section-media-gallery" className={`w-full space-y-3 ${className}`}>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {items.map((item, idx) => (
            <div
              key={idx}
              onClick={() => setLightboxIndex(idx)}
              className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100 cursor-pointer shadow-xs hover:shadow-md transition-all"
            >
              <img
                src={item.url}
                alt={item.alt || `Gallery item ${idx + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <Maximize2 className="w-5 h-5 text-white drop-shadow" />
              </div>
            </div>
          ))}
        </div>

        {/* Lightbox Modal */}
        {lightboxIndex !== null && (
          <div
            data-testid="gallery-lightbox-modal"
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLightboxIndex(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              aria-label="Close lightbox"
            >
              <X className="w-6 h-6" />
            </button>

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((prev) => (prev! === 0 ? items.length - 1 : prev! - 1));
                  }}
                  className="absolute left-4 p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-8 h-8" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((prev) => (prev! === items.length - 1 ? 0 : prev! + 1));
                  }}
                  className="absolute right-4 p-2 text-white/80 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-8 h-8" />
                </button>
              </>
            )}

            <div
              className="max-w-4xl max-h-[85vh] flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={items[lightboxIndex].url}
                alt={items[lightboxIndex].alt || 'Gallery full view'}
                className="max-w-full max-h-[75vh] object-contain rounded-lg shadow-2xl"
              />
              {items[lightboxIndex].caption && (
                <p className="text-sm text-slate-300 text-center mt-3 max-w-xl">
                  {items[lightboxIndex].caption}
                </p>
              )}
              <span className="text-xs text-slate-400 mt-1 font-mono">
                {lightboxIndex + 1} / {items.length}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- 3. SLIDER / CAROUSEL PRESENTATION ---
  if (config.type === 'slider' && config.galleryItems && config.galleryItems.length > 0) {
    const items = config.galleryItems;
    const intervalMs = config.sliderIntervalMs || 4000;

    useEffect(() => {
      if (config.sliderAutoplay === false || isPaused || items.length <= 1) return;
      const timer = setInterval(() => {
        setActiveSlide((prev) => (prev === items.length - 1 ? 0 : prev + 1));
      }, intervalMs);
      return () => clearInterval(timer);
    }, [config.sliderAutoplay, isPaused, items.length, intervalMs]);

    return (
      <div
        data-testid="section-media-slider"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className={`relative overflow-hidden w-full ${getAspectClass(config.aspectRatio)} ${getRoundedClass(
          config.roundedCorners
        )} ${getShadowClass(config.shadow)} ${className}`}
      >
        <div
          className="flex h-full transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeSlide * 100}%)` }}
        >
          {items.map((item, idx) => (
            <div key={idx} className="min-w-full h-full relative">
              <img
                src={item.url}
                alt={item.alt || `Slide ${idx + 1}`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                className="w-full h-full object-cover"
              />
              {item.caption && (
                <div className="absolute bottom-0 inset-x-0 bg-black/60 backdrop-blur-xs p-3 text-xs text-white text-center">
                  {item.caption}
                </div>
              )}
            </div>
          ))}
        </div>

        {items.length > 1 && config.sliderShowArrows !== false && (
          <>
            <button
              type="button"
              onClick={() => setActiveSlide((prev) => (prev === 0 ? items.length - 1 : prev - 1))}
              className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-xs transition-colors"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveSlide((prev) => (prev === items.length - 1 ? 0 : prev + 1))}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-xs transition-colors"
              aria-label="Next slide"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {items.length > 1 && config.sliderShowDots !== false && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
            {items.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveSlide(idx)}
                className={`h-2 rounded-full transition-all ${
                  activeSlide === idx ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // --- 4. VIDEO SHOWCASE PRESENTATION ---
  if (config.type === 'video' && config.videoUrl) {
    return (
      <div
        data-testid="section-media-video"
        className={`relative overflow-hidden w-full ${getAspectClass(
          config.videoAspectRatio || '16/9'
        )} ${getRoundedClass(config.roundedCorners)} ${getShadowClass(config.shadow)} ${className}`}
      >
        <video
          src={config.videoUrl}
          poster={config.videoPosterUrl}
          controls={config.videoControls !== false}
          autoPlay={config.videoAutoplay || false}
          muted={config.videoAutoplay || false}
          loop={config.videoLoop || false}
          playsInline={true}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  // --- 5. IMAGE + VIDEO COMBO PRESENTATION ---
  if (config.type === 'image_video_combo' && config.imageUrl && config.comboSecondaryUrl) {
    return (
      <div
        data-testid="section-media-combo"
        className={`grid grid-cols-1 sm:grid-cols-2 gap-4 w-full ${className}`}
      >
        <div
          className={`relative overflow-hidden aspect-video ${getRoundedClass(
            config.roundedCorners
          )} ${getShadowClass(config.shadow)}`}
        >
          <img
            src={config.imageUrl}
            alt={config.imageAlt || 'Combo primary image'}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        </div>
        <div
          className={`relative overflow-hidden aspect-video ${getRoundedClass(
            config.roundedCorners
          )} ${getShadowClass(config.shadow)}`}
        >
          <video
            src={config.comboSecondaryUrl}
            controls={true}
            playsInline={true}
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    );
  }

  return null;
};
