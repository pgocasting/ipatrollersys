import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, X, Maximize2, Clock, ImageOff } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { cn } from '@/lib/utils';

const TONES = {
  before: { letter: 'B', badge: 'bg-blue-600', text: 'text-blue-700', ring: 'ring-blue-500', label: 'Before' },
  after: { letter: 'A', badge: 'bg-emerald-600', text: 'text-emerald-700', ring: 'ring-emerald-500', label: 'After' },
  neutral: { letter: '', badge: 'bg-slate-700', text: 'text-slate-700', ring: 'ring-slate-500', label: 'Photos' },
};

const formatTimestamp = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
};

/**
 * Photo viewer for one side (Before / After): large photo, arrows, thumbnails,
 * upload time and a full-screen view.
 * Props: photos[], timestamps[], tone ("before" | "after"), label, title (legacy), emptyText
 */
export const PhotoCarousel = ({ photos, timestamps, title, tone = 'neutral', label, emptyText }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const photoArray = (Array.isArray(photos) ? photos : [photos]).filter(Boolean);
  const timestampArray = Array.isArray(timestamps) ? timestamps : [timestamps];
  const t = TONES[tone] || TONES.neutral;
  const name = label || title || t.label;
  const count = photoArray.length;

  const goToPrevious = () => setCurrentIndex((i) => (i === 0 ? count - 1 : i - 1));
  const goToNext = () => setCurrentIndex((i) => (i === count - 1 ? 0 : i + 1));

  // Arrow keys move between photos in the full-screen view
  useEffect(() => {
    if (!isFullscreen || count < 2) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') goToPrevious();
      if (e.key === 'ArrowRight') goToNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen, count]);

  useEffect(() => {
    if (currentIndex > count - 1) setCurrentIndex(0);
  }, [count, currentIndex]);

  const header = (
    <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        {t.letter && (
          <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white', t.badge)}>{t.letter}</span>
        )}
        <span className={cn('truncate text-sm font-semibold', t.text)}>{name}</span>
      </div>
      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
        {count} photo{count === 1 ? '' : 's'}
      </span>
    </div>
  );

  if (count === 0) {
    return (
      <div className="flex min-w-0 flex-col rounded-lg border bg-white">
        {header}
        <div className="m-3 flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-slate-200 bg-slate-50 text-center text-slate-400">
          <ImageOff className="size-6" />
          <span className="text-sm font-medium">{emptyText || `No ${name.toLowerCase()} photos`}</span>
        </div>
      </div>
    );
  }

  const index = Math.min(currentIndex, count - 1);
  const currentPhoto = photoArray[index];
  const currentTime = formatTimestamp(timestampArray[index]);

  return (
    <div className="flex min-w-0 flex-col rounded-lg border bg-white">
      {header}

      <div className="space-y-2 p-3">
        {/* Main photo — shown whole (not cropped) so stamps and captions stay readable */}
        <div className="group relative overflow-hidden rounded-md bg-slate-900">
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="block aspect-[4/3] w-full cursor-zoom-in"
            aria-label={`Open ${name.toLowerCase()} photo ${index + 1} full screen`}
          >
            <img src={currentPhoto} alt={`${name} ${index + 1}`} className="size-full object-contain" />
          </button>

          <span className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
            <Maximize2 className="size-3" />
            Full screen
          </span>

          {count > 1 && (
            <>
              <button
                type="button"
                onClick={goToPrevious}
                className="absolute left-2 top-1/2 flex size-9 -translate-y-1/2 sm:size-8 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow ring-1 ring-black/5 transition hover:bg-white"
                aria-label="Previous photo"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={goToNext}
                className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 sm:size-8 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow ring-1 ring-black/5 transition hover:bg-white"
                aria-label="Next photo"
              >
                <ChevronRight className="size-4" />
              </button>
              <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white">
                {index + 1} / {count}
              </span>
            </>
          )}
        </div>

        {/* Thumbnails */}
        {count > 1 && (
          <div className="flex gap-1.5 overflow-x-auto overscroll-x-contain p-0.5 pb-1">
            {photoArray.map((photo, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentIndex(i)}
                className={cn(
                  'size-14 shrink-0 overflow-hidden rounded-md border bg-slate-100 transition sm:size-12',
                  i === index ? cn('ring-2 ring-offset-1', t.ring) : 'opacity-70 hover:opacity-100'
                )}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
              >
                <img src={photo} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {currentTime && (
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3" />
            Uploaded {currentTime}
          </p>
        )}
      </div>

      {/* Full-screen view (its own dialog so it covers the whole screen) */}
      <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
        <DialogContent
          showCloseButton={false}
          data-fullscreen=""
          className="flex h-[100dvh] max-h-[100dvh] w-screen max-w-none flex-col items-center justify-center gap-0 rounded-none border-0 bg-black/95 px-2 pb-[max(1rem,env(safe-area-inset-bottom))] pt-16 shadow-none sm:max-w-none sm:p-4 lg:max-w-none"
        >
          <DialogTitle className="sr-only">{name} photo {index + 1} of {count}</DialogTitle>
          <DialogDescription className="sr-only">Use the arrow keys to see the other photos. Press Escape to close.</DialogDescription>

          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="absolute right-3 top-3 z-10 flex size-10 items-center sm:right-4 sm:top-4 justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            aria-label="Close full screen"
            title="Close (Esc)"
          >
            <X className="size-5" />
          </button>

          <img src={currentPhoto} alt={`${name} ${index + 1}`} className="max-h-[calc(100%-6rem)] max-w-full rounded-md object-contain sm:max-h-[82dvh]" />

          {count > 1 && (
            <>
              <button
                type="button"
                onClick={goToPrevious}
                className="absolute left-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 ring-1 ring-white/15 sm:left-4 sm:bg-white/10 sm:ring-0 text-white transition hover:bg-white/20"
                aria-label="Previous photo"
              >
                <ChevronLeft className="size-6" />
              </button>
              <button
                type="button"
                onClick={goToNext}
                className="absolute right-2 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 ring-1 ring-white/15 sm:right-4 sm:bg-white/10 sm:ring-0 text-white transition hover:bg-white/20"
                aria-label="Next photo"
              >
                <ChevronRight className="size-6" />
              </button>
            </>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-2 text-center text-sm text-white/90 sm:mt-4">
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold text-white', t.badge)}>{name}</span>
            <span className="tabular-nums">{index + 1} of {count}</span>
            {currentTime && <span className="text-white/60">· {currentTime}</span>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PhotoCarousel;
