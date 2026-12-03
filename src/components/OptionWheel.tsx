import React, { useRef, useState, useCallback, useEffect, CSSProperties } from 'react';
import './OptionWheel.css';

const DEFAULT_ITEMS = [
  'Ambient',
  'House',
  'Techno',
  'Jazz',
  'Lo-Fi',
  'Synthwave',
  'Trance',
  'Funk',
  'Disco',
  'Hip-Hop',
  'Chillwave',
  'Drum & Bass'
];

export interface OptionWheelProps {
  items?: string[];
  defaultSelected?: number;
  onChange?: (index: number, item: string) => void;
  textColor?: string;
  activeColor?: string;
  side?: 'left' | 'right';
  fontSize?: number;
  spacing?: number;
  curve?: number;
  tilt?: number;
  blur?: number;
  fade?: number;
  minOpacity?: number;
  smoothing?: number;
  inset?: number;
  loop?: boolean;
  draggable?: boolean;
  soundUrl?: string;
  soundVolume?: number;
  syncScrollOnMobile?: boolean;
  className?: string;
}

export const OptionWheel: React.FC<OptionWheelProps> = ({
  items = DEFAULT_ITEMS,
  defaultSelected = 2,
  onChange,
  textColor = '#64748b',
  activeColor = '#ffffff',
  side = 'left',
  fontSize = 1.6,
  spacing = 1.8,
  curve = 1.2,
  tilt = 7,
  blur = 2.5,
  fade = 0.35,
  minOpacity = 0.05,
  smoothing = 200,
  inset = 40,
  loop = false,
  draggable = true,
  soundUrl = '',
  soundVolume = 0.5,
  syncScrollOnMobile = true,
  className = ''
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const posRef = useRef(defaultSelected);
  const targetRef = useRef(defaultSelected);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef(0);
  const cfgRef = useRef<Record<string, any>>({});
  const onChangeRef = useRef(onChange);
  const selectedRef = useRef(defaultSelected);
  const wheelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mobileSnapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef<{ y: number; start: number; id: number } | null>(null);
  const dragMovedRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef('');
  const lastTickRef = useRef(0);
  const [isMobileView, setIsMobileView] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth < 768 ||
      Boolean(window.matchMedia?.('(hover: none), (pointer: coarse)')?.matches)
    );
  });
  const [selectedIndex, setSelectedIndex] = useState(() => {
    if (typeof window !== 'undefined' && syncScrollOnMobile) {
      const mobile =
        window.innerWidth < 768 ||
        Boolean(window.matchMedia?.('(hover: none), (pointer: coarse)')?.matches);
      if (mobile) return 0;
    }
    return defaultSelected;
  });
  const [isDragging, setIsDragging] = useState(false);

  onChangeRef.current = onChange;

  // Calculate pixel row height dynamically
  const getRowHeight = useCallback(() => {
    const remPx = typeof window !== 'undefined'
      ? (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16)
      : 16;
    return Math.max(fontSize * spacing * remPx, 24);
  }, [fontSize, spacing]);

  cfgRef.current = {
    count: items.length,
    items,
    rowH: getRowHeight(),
    curve,
    tilt,
    blur,
    fade,
    minOpacity,
    side,
    loop,
    smoothing,
    draggable,
    soundUrl,
    soundVolume,
    textColor,
    activeColor
  };

  const renderFrame = useCallback(() => {
    const cfg = cfgRef.current;
    const els = itemRefs.current;
    const n = cfg.count;
    if (!n) return;

    const cur = Number.isFinite(posRef.current) ? posRef.current : 0;
    const mirror = cfg.side === 'right' ? -1 : 1;
    const tiltRad = (cfg.tilt * Math.PI) / 180;
    const R = tiltRad > 0.0005 ? cfg.rowH / tiltRad : 0;

    for (let i = 0; i < n; i++) {
      const el = els[i];
      if (!el) continue;
      let d = i - cur;
      if (cfg.loop && n > 1) {
        d = ((d % n) + n) % n;
        if (d > n / 2) d -= n;
      }
      const dist = Math.abs(d);
      let x = 0;
      let y = d * cfg.rowH;
      let rot = 0;
      if (R > 0) {
        const ang = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, d * tiltRad));
        y = R * Math.sin(ang);
        x = -mirror * R * (1 - Math.cos(ang)) * cfg.curve;
        rot = (mirror * ang * 180) / Math.PI;
      }

      const p = Math.max(0, 1 - Math.min(dist, 1));
      el.style.transform = `translate(${x.toFixed(2)}px, calc(${y.toFixed(2)}px - 50%)) rotate(${rot.toFixed(3)}deg)`;
      el.style.opacity = String(Math.max(cfg.minOpacity, 1 - dist * cfg.fade));
      el.style.filter = cfg.blur > 0 ? `blur(${(dist * cfg.blur).toFixed(2)}px)` : 'none';
      el.style.color = p > 0.5 ? cfg.activeColor : cfg.textColor;
      el.style.fontWeight = p > 0.5 ? '600' : '300';
    }
  }, []);

  const runFrame = useCallback((now: number) => {
    const dt = Math.min((now - lastRef.current) / 1000, 0.05);
    lastRef.current = now;
    const cfg = cfgRef.current;
    const tau = Math.max(cfg.smoothing, 1) / 1000;
    const k = 1 - Math.exp(-dt / tau);

    const target = Number.isFinite(targetRef.current) ? targetRef.current : 0;
    const cur = Number.isFinite(posRef.current) ? posRef.current : 0;
    let next = cur + (target - cur) * k;
    const settled = Math.abs(target - next) < 0.0005;
    if (settled) next = target;
    posRef.current = next;

    renderFrame();

    if (!settled) {
      rafRef.current = requestAnimationFrame(runFrame);
    } else {
      rafRef.current = null;
    }
  }, [renderFrame]);

  const startLoop = useCallback(() => {
    if (rafRef.current != null) return;
    lastRef.current = performance.now();
    rafRef.current = requestAnimationFrame(runFrame);
  }, [runFrame]);

  const playTick = useCallback(() => {
    const { soundUrl, soundVolume } = cfgRef.current;
    if (!soundUrl) return;
    const now = performance.now();
    if (now - lastTickRef.current < 70) return;
    lastTickRef.current = now;
    if (!audioRef.current || audioUrlRef.current !== soundUrl) {
      audioRef.current = new Audio(soundUrl);
      audioRef.current.preload = 'auto';
      audioUrlRef.current = soundUrl;
    }
    const audio = audioRef.current;
    audio.volume = Math.min(Math.max(soundVolume, 0), 1);
    audio.currentTime = 0;
    audio.play()?.catch(() => {});
  }, []);

  const applyTarget = useCallback(
    (value: number, snap: boolean) => {
      const cfg = cfgRef.current;
      let v = Number.isFinite(value) ? value : 0;
      if (!cfg.loop) v = Math.min(Math.max(v, 0), Math.max(cfg.count - 1, 0));
      if (snap) v = Math.round(v);
      targetRef.current = v;
      const idx = ((Math.round(v) % cfg.count) + cfg.count) % cfg.count;
      if (idx !== selectedRef.current) {
        selectedRef.current = idx;
        setSelectedIndex(idx);
        onChangeRef.current?.(idx, cfg.items[idx]);
        playTick();
      }
      startLoop();
    },
    [startLoop, playTick]
  );

  // Track mobile/touch viewport for scroll-driven mobile wheel behavior
  useEffect(() => {
    const checkMobile = () =>
      window.innerWidth < 768 ||
      Boolean(window.matchMedia?.('(hover: none), (pointer: coarse)')?.matches);

    const update = () => setIsMobileView(checkMobile());
    update();

    const widthMq = window.matchMedia('(max-width: 767px)');
    const pointerMq = window.matchMedia('(hover: none), (pointer: coarse)');
    widthMq.addEventListener('change', update);
    pointerMq.addEventListener('change', update);
    window.addEventListener('resize', update, { passive: true });
    return () => {
      widthMq.removeEventListener('change', update);
      pointerMq.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  // Initialize position for desktop; mobile uses scroll-sync starting from 0
  useEffect(() => {
    if (isMobileView && syncScrollOnMobile) return;
    posRef.current = defaultSelected;
    targetRef.current = defaultSelected;
    selectedRef.current = defaultSelected;
    setSelectedIndex(defaultSelected);
    renderFrame();
  }, [defaultSelected, items.length, isMobileView, syncScrollOnMobile, renderFrame]);

  // Mobile scroll-sync: start from top skill (index 0) and scroll down through all skills as user scrolls down
  useEffect(() => {
    if (!isMobileView || !syncScrollOnMobile) return;
    const el = rootRef.current;
    if (!el) return;

    let scrollRaf = 0;

    const getProgressTarget = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const maxIdx = Math.max(cfgRef.current.count - 1, 0);

      // Keep top skill (0) active when the list arrives in view (rect.top >= 48% vh),
      // then roll smoothly to the final skill as the list scrolls upward.
      const startTop = vh * 0.48;
      const endTop = -rect.height * 0.35;
      const raw = (startTop - rect.top) / Math.max(startTop - endTop, 180);
      const progress = Math.min(Math.max(raw, 0), 1);
      return progress * maxIdx;
    };

    // Set initial frame immediately without waiting for animation
    const initialTarget = getProgressTarget();
    posRef.current = initialTarget;
    targetRef.current = initialTarget;
    const initialIdx = Math.round(initialTarget);
    selectedRef.current = initialIdx;
    setSelectedIndex(initialIdx);
    renderFrame();

    const updateFromScroll = () => {
      scrollRaf = 0;
      const nextTarget = getProgressTarget();
      applyTarget(nextTarget, false);

      if (mobileSnapTimerRef.current) clearTimeout(mobileSnapTimerRef.current);
      mobileSnapTimerRef.current = setTimeout(() => {
        applyTarget(targetRef.current, true);
      }, 180);
    };

    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(updateFromScroll);
    };

    // Capture phase catches scrolling even if an outer wrapper/iframe scrolls instead of window
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      if (mobileSnapTimerRef.current) clearTimeout(mobileSnapTimerRef.current);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
    };
  }, [isMobileView, syncScrollOnMobile, items.length, applyTarget, renderFrame]);

  // Wheel scrolling listener
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      const cfg = cfgRef.current;
      const step = e.deltaMode === 1 ? e.deltaY * 0.5 : e.deltaY / (cfg.rowH * 1.2);
      const currentPos = targetRef.current;
      const isAtTop = currentPos <= 0.05;
      const isAtBottom = currentPos >= cfg.count - 1 - 0.05;

      if (!cfg.loop) {
        if (isAtTop && e.deltaY < 0) {
          // At top of list and scrolling up -> allow window page to scroll up
          return;
        }
        if (isAtBottom && e.deltaY > 0) {
          // At bottom of list and scrolling down -> allow window page to scroll down
          return;
        }
      }

      e.preventDefault();
      applyTarget(currentPos + step, false);

      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
      wheelTimerRef.current = setTimeout(() => {
        applyTarget(targetRef.current, true);
      }, 150);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, [applyTarget]);

  // Pointer drag events (mouse/pen drag; mobile touch uses native vertical scroll-sync)
  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!cfgRef.current.draggable) return;
    if (isMobileView && syncScrollOnMobile && e.pointerType === 'touch') return;
    dragRef.current = { y: e.clientY, start: targetRef.current, id: e.pointerId };
    dragMovedRef.current = false;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  }, [isMobileView, syncScrollOnMobile]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dy = e.clientY - drag.y;
      if (Math.abs(dy) > 3) {
        dragMovedRef.current = true;
      }
      if (dragMovedRef.current) {
        applyTarget(drag.start - dy / cfgRef.current.rowH, false);
      }
    },
    [applyTarget]
  );

  const handlePointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragRef.current) return;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {}
      if (dragMovedRef.current) {
        applyTarget(targetRef.current, true);
      }
      dragRef.current = null;
      setIsDragging(false);
    },
    [applyTarget]
  );

  const handleItemClick = useCallback(
    (index: number) => {
      if (dragMovedRef.current) return;
      const cfg = cfgRef.current;
      const cur = targetRef.current;
      let d = index - (((cur % cfg.count) + cfg.count) % cfg.count);
      if (cfg.loop && cfg.count > 1) {
        if (d > cfg.count / 2) d -= cfg.count;
        else if (d < -cfg.count / 2) d += cfg.count;
      }
      applyTarget(cur + d, true);
    },
    [applyTarget]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      let delta: number | null = null;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') delta = -1;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') delta = 1;
      if (delta == null) return;
      e.preventDefault();
      applyTarget(Math.round(targetRef.current) + delta, true);
    },
    [applyTarget]
  );

  // Re-render when visual style props change
  useEffect(() => {
    renderFrame();
  }, [textColor, activeColor, fontSize, spacing, curve, tilt, blur, fade, minOpacity, side, loop, smoothing, renderFrame]);

  useEffect(
    () => () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
      if (mobileSnapTimerRef.current) clearTimeout(mobileSnapTimerRef.current);
      audioRef.current?.pause();
    },
    []
  );

  return (
    <div
      ref={rootRef}
      role="listbox"
      tabIndex={0}
      aria-label="Option wheel"
      className={`option-wheel${side === 'right' ? ' option-wheel--right' : ''}${isDragging ? ' option-wheel--dragging' : ''}${className ? ` ${className}` : ''}`}
      style={{
        '--ow-text-color': textColor,
        '--ow-active-color': activeColor,
        '--ow-font-size': `${fontSize}rem`,
        '--ow-inset': `${inset}px`
      } as CSSProperties}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
    >
      {items.map((label, index) => (
        <div
          key={`${label}-${index}`}
          ref={el => {
            itemRefs.current[index] = el;
          }}
          role="option"
          aria-selected={selectedIndex === index}
          className={`option-wheel__item${selectedIndex === index ? ' option-wheel__item--selected' : ''}`}
          onClick={() => handleItemClick(index)}
        >
          {label}
        </div>
      ))}
    </div>
  );
};

export default OptionWheel;
