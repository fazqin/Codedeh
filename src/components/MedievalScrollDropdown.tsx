import { useEffect, useRef, useState } from 'react';

export interface ScrollMenuItem {
  label: string;
  href: string;
}

interface Props {
  label: string;
  items: ScrollMenuItem[];
  triggerClassName?: string;
}

/** 16-bit medieval parchment scroll dropdown using CSS border-image-slice and stepped unroll animation. */
export default function MedievalScrollDropdown({
  label,
  items,
  triggerClassName = '',
}: Props) {
  const [open, setOpen] = useState(false);
  const groupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (groupRef.current && !groupRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={groupRef}
      data-open={open ? 'true' : undefined}
      onMouseLeave={() => setOpen(false)}
      className="medieval-scroll-group relative inline-flex"
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 ${triggerClassName}`}
      >
        <span>{label}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 7 5"
          className="size-2.5 shrink-0 opacity-75"
          shapeRendering="crispEdges"
        >
          <rect x="0" y="1" width="7" height="1" fill="currentColor" />
          <rect x="1" y="2" width="5" height="1" fill="currentColor" />
          <rect x="2" y="3" width="3" height="1" fill="currentColor" />
          <rect x="3" y="4" width="1" height="1" fill="currentColor" />
        </svg>
      </button>

      {/* Seamless hover bridge below the trigger button */}
      <div className="medieval-scroll-dropdown absolute top-full left-0 z-50 pt-1.5">
        <div role="menu" aria-label={label} className="medieval-scroll-panel">
          <ul className="-my-1.5 space-y-0.5">
            {items.map((item) => (
              <li key={item.href}>
                <a
                  role="menuitem"
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="medieval-scroll-item flex items-center gap-2 border-b border-[var(--scroll-ink)]/15 px-1.5 py-2 text-[13px] leading-snug font-bold whitespace-nowrap last:border-b-0"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 6 7"
                    className="medieval-scroll-arrow size-2.5 shrink-0"
                    shapeRendering="crispEdges"
                  >
                    <rect x="0" y="0" width="1" height="7" fill="currentColor" />
                    <rect x="1" y="1" width="1" height="5" fill="currentColor" />
                    <rect x="2" y="2" width="1" height="3" fill="currentColor" />
                    <rect x="3" y="3" width="1" height="1" fill="currentColor" />
                  </svg>
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
