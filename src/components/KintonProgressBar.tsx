import { useEffect, useRef } from 'react';

interface Props {
  value: number;
  ariaLabel: string;
  variant?: 'kinton' | 'petir';
}

/** Seamless pixel progress bar synced with Kinton cloud or blue lightning via damped inertia motion. */
export default function KintonProgressBar({
  value,
  ariaLabel,
  variant = 'kinton',
}: Props) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));

  const fillRef = useRef<HTMLDivElement>(null);
  const cloudAnchorRef = useRef<HTMLDivElement>(null);
  const boltWrapRef = useRef<HTMLDivElement>(null);
  const sparkRef = useRef<HTMLSpanElement>(null);
  const posRef = useRef<number>(clamped);
  const velRef = useRef<number>(0);
  const targetRef = useRef<number>(clamped);
  const rafRef = useRef<number>(0);

  targetRef.current = clamped;

  useEffect(() => {
    const applyPosition = (pos: number) => {
      const safe = Math.min(100, Math.max(0, pos));
      if (fillRef.current) {
        fillRef.current.style.width = `${safe}%`;
      }
      if (cloudAnchorRef.current) {
        cloudAnchorRef.current.style.width = `${safe}%`;
        cloudAnchorRef.current.style.opacity = safe > 0.2 ? '1' : '0';
      }
      if (boltWrapRef.current) {
        boltWrapRef.current.style.width = `${safe}%`;
      }
      if (sparkRef.current) {
        sparkRef.current.style.left = `${safe}%`;
        sparkRef.current.style.opacity = safe > 1 ? '1' : '0';
      }
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) {
      posRef.current = targetRef.current;
      velRef.current = 0;
      applyPosition(targetRef.current);
      return;
    }

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);

    let lastTime = performance.now();
    const step = (now: number) => {
      const dt = Math.min(48, Math.max(4, now - lastTime));
      lastTime = now;
      const scale = dt / 16.6667;

      const diff = targetRef.current - posRef.current;
      velRef.current = velRef.current * Math.pow(0.8, scale) + diff * 0.065 * scale;
      posRef.current += velRef.current * scale;

      if (Math.abs(diff) < 0.05 && Math.abs(velRef.current) < 0.05) {
        posRef.current = targetRef.current;
        velRef.current = 0;
        applyPosition(posRef.current);
        rafRef.current = 0;
        return;
      }

      applyPosition(posRef.current);
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [clamped]);

  const isPetir = variant === 'petir';

  return (
    <div
      className="relative py-2"
      style={isPetir ? undefined : { clipPath: 'inset(-14px -16px -14px 0px)' }}
    >
      <div
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped)}
        className="relative h-2.5 w-full overflow-hidden border-2 border-[var(--pixel-border)] bg-[var(--pixel-editor)]"
      >
        <div
          ref={fillRef}
          style={{ width: `${posRef.current}%` }}
          className={`relative h-full overflow-hidden ${isPetir ? 'petir-bar-fill' : 'kinton-bar-fill'}`}
        >
          <div
            aria-hidden="true"
            className={`${isPetir ? 'petir-trail-shimmer' : 'kinton-trail-shimmer'} pointer-events-none absolute inset-0`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 right-0 w-8 ${
              isPetir ? 'petir-bar-edge' : 'kinton-bar-edge'
            }`}
          />
        </div>
      </div>

      {isPetir ? (
        <>
          <div
            ref={boltWrapRef}
            aria-hidden="true"
            style={{
              width: `${posRef.current}%`,
              overflowX: 'clip',
              overflowY: 'visible',
            }}
            className="pointer-events-none absolute inset-y-0 left-0 z-10"
          >
            <div className="petir-lightning-arc absolute inset-x-0 top-1/2 h-7 -translate-y-1/2" />
          </div>
          <span
            ref={sparkRef}
            aria-hidden="true"
            style={{
              left: `${posRef.current}%`,
              opacity: posRef.current > 1 ? 1 : 0,
            }}
            className="petir-spark-tip pointer-events-none absolute top-1/2 z-20 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
          />
        </>
      ) : (
        <div
          ref={cloudAnchorRef}
          aria-hidden="true"
          style={{
            width: `${posRef.current}%`,
            opacity: clamped > 0 && posRef.current > 0.2 ? 1 : 0,
          }}
          className="pointer-events-none absolute inset-y-0 left-0 z-10 overflow-visible"
        >
          <img
            src="/kinton_progress_bar.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            style={{
              right: '-12px',
              top: '50%',
              transform: 'translateY(-50%)',
            }}
            className="kinton-cloud-glow pointer-events-none absolute h-[26px] w-auto max-w-none object-contain select-none"
          />
        </div>
      )}
    </div>
  );
}
