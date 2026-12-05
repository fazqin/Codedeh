import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';

interface Props {
  ariaLabel: string;
  visibleOnMobile: boolean;
  resetKey?: string | number;
  children: ReactNode;
}

const THUMB_HEIGHT = 210;
const TRACK_PAD = 8;

/** Split-panel scroll container with an interactive pixel sword scrollbar along the center divider. */
export default function SwordScrollPane({
  ariaLabel,
  visibleOnMobile,
  resetKey,
  children,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cleanupDragRef = useRef<(() => void) | null>(null);

  const [thumbTop, setThumbTop] = useState(TRACK_PAD);
  const [canScroll, setCanScroll] = useState(false);

  const syncThumb = useCallback(() => {
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const travel = Math.max(0, track.clientHeight - THUMB_HEIGHT - TRACK_PAD * 2);
    const scrollable = maxScroll > 2 && travel > 0;
    setCanScroll(scrollable);

    if (!scrollable) {
      setThumbTop(TRACK_PAD);
      return;
    }

    const ratio = Math.min(1, Math.max(0, el.scrollTop / maxScroll));
    setThumbTop(TRACK_PAD + ratio * travel);
  }, []);

  useEffect(() => {
    syncThumb();
    const el = scrollRef.current;
    if (!el) return;

    const observer = new ResizeObserver(syncThumb);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    if (trackRef.current) observer.observe(trackRef.current);

    return () => observer.disconnect();
  }, [resetKey, syncThumb]);

  useEffect(() => () => cleanupDragRef.current?.(), []);

  function handleTrackPointerDown(event: PointerEvent<HTMLDivElement>): void {
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const travel = Math.max(0, track.clientHeight - THUMB_HEIGHT - TRACK_PAD * 2);
    if (maxScroll <= 2 || travel <= 0) return;

    const rect = track.getBoundingClientRect();
    const y = event.clientY - rect.top - TRACK_PAD - THUMB_HEIGHT / 2;
    const ratio = Math.min(1, Math.max(0, y / travel));
    el.scrollTop = ratio * maxScroll;
  }

  function handleThumbPointerDown(event: PointerEvent<HTMLDivElement>): void {
    event.stopPropagation();
    event.preventDefault();

    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const travel = Math.max(0, track.clientHeight - THUMB_HEIGHT - TRACK_PAD * 2);
    if (maxScroll <= 2 || travel <= 0) return;

    cleanupDragRef.current?.();
    const startY = event.clientY;
    const startScrollTop = el.scrollTop;

    const onMove = (moveEvent: globalThis.PointerEvent) => {
      const deltaY = moveEvent.clientY - startY;
      const next = startScrollTop + (deltaY / travel) * maxScroll;
      el.scrollTop = Math.min(maxScroll, Math.max(0, next));
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      cleanupDragRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    cleanupDragRef.current = onUp;
  }

  return (
    <section
      aria-label={ariaLabel}
      className={`min-h-0 border-[var(--pixel-border)] bg-[var(--pixel-panel)] lg:flex lg:border-r-2 ${
        visibleOnMobile ? 'flex' : 'hidden'
      }`}
    >
      <div
        ref={scrollRef}
        onScroll={syncThumb}
        className="panel-hide-scrollbar min-h-0 flex-1 overflow-y-auto p-5 pr-8 lg:p-6 lg:pr-10"
      >
        {children}
      </div>

      {/* Ultra-narrow split rail with oversized pixel sword thumb */}
      <div
        ref={trackRef}
        onPointerDown={handleTrackPointerDown}
        aria-hidden="true"
        className="relative z-20 w-2.5 shrink-0 cursor-pointer overflow-visible select-none border-l-2 border-[var(--pixel-border)] bg-[var(--pixel-terminal)]"
      >
        <div className="pointer-events-none absolute inset-y-2 left-1/2 w-[2px] -translate-x-1/2 bg-[var(--pixel-border)]" />
        <div
          onPointerDown={handleThumbPointerDown}
          style={{
            height: `${THUMB_HEIGHT}px`,
            width: `${THUMB_HEIGHT}px`,
            transform: `translate(-50%, ${thumbTop}px)`,
          }}
          className={`absolute top-0 left-1/2 flex max-w-none items-center justify-center transition-opacity ${
            canScroll
              ? 'cursor-grab opacity-100 active:cursor-grabbing'
              : 'cursor-default opacity-50'
          }`}
        >
          <img
            src="/scrollbar.png"
            alt=""
            draggable={false}
            className="pointer-events-none h-full w-full max-w-none object-contain select-none"
          />
        </div>
      </div>
    </section>
  );
}
