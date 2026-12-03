import React, { useEffect, useRef, useState } from "react";

interface ArcMetrics {
  cardWidth: number;
  gap: number;
  topOffsetPx: number;
  cardHeightPx: number;
}

function getArcMetrics(viewportWidth: number): ArcMetrics {
  if (viewportWidth < 640) {
    return {
      cardWidth: 272,
      gap: 24,
      topOffsetPx: 14,
      cardHeightPx: 430,
    };
  }
  if (viewportWidth < 1024) {
    return {
      cardWidth: 308,
      gap: 32,
      topOffsetPx: 16,
      cardHeightPx: 440,
    };
  }
  if (viewportWidth < 1280) {
    return {
      cardWidth: 336,
      gap: 36,
      topOffsetPx: 16,
      cardHeightPx: 440,
    };
  }
  if (viewportWidth < 1536) {
    return {
      cardWidth: 380,
      gap: 42,
      topOffsetPx: 18,
      cardHeightPx: 480,
    };
  }
  return {
    cardWidth: 420,
    gap: 48,
    topOffsetPx: 18,
    cardHeightPx: 520,
  };
}

interface ProofArcMarqueeProps<T> {
  items: T[];
  renderCard: (item: T, slotIndex: number) => React.ReactNode;
  speedPxPerSec?: number;
  cycles?: number;
}

export default function ProofArcMarquee<T>({
  items,
  renderCard,
  speedPxPerSec = 42,
  cycles = 3,
}: ProofArcMarqueeProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const prevDxRef = useRef<number[]>([]);
  const [metrics, setMetrics] = useState<ArcMetrics>(() =>
    getArcMetrics(typeof window !== "undefined" ? window.innerWidth : 1280)
  );

  // Build tiled slots so card wrapping always happens off-screen across ultrawide viewports
  const slots = React.useMemo(() => {
    const out: { item: T; cycle: number; itemIndex: number }[] = [];
    if (items.length === 0) return out;
    for (let c = 0; c < cycles; c++) {
      for (let i = 0; i < items.length; i++) {
        out.push({ item: items[i], cycle: c, itemIndex: i });
      }
    }
    return out;
  }, [items, cycles]);

  // Positive velocity glides Left -> Right so cards travel from Before (left) through the middle into After (right)
  const offsetRef = useRef(0);
  const velocityRef = useRef(speedPxPerSec);
  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);
  const isVisibleRef = useRef(true);
  const reducedMotionRef = useRef(false);

  // Pointer drag refs
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    pointerType: string;
    startX: number;
    startY: number;
    lastX: number;
    moved: boolean;
    axisLocked: "none" | "horizontal" | "vertical";
  }>({
    active: false,
    pointerId: null,
    pointerType: "",
    startX: 0,
    startY: 0,
    lastX: 0,
    moved: false,
    axisLocked: "none",
  });
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const updateMetrics = () => {
      setMetrics(getArcMetrics(window.innerWidth));
    };
    updateMetrics();
    window.addEventListener("resize", updateMetrics, { passive: true });
    return () => window.removeEventListener("resize", updateMetrics);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    const onMqChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener("change", onMqChange);
    return () => mq.removeEventListener("change", onMqChange);
  }, []);

  // Keep layout function reusable for RAF ticks, initial placement, and pointer scrubbing
  const layoutSlots = React.useCallback(() => {
    const count = slots.length;
    if (count === 0) return;

    const step = metrics.cardWidth + metrics.gap;
    const totalSpan = count * step;
    const halfSpan = totalSpan / 2;

    for (let i = 0; i < count; i++) {
      const el = slotRefs.current[i];
      if (!el) continue;

      const raw = i * step + offsetRef.current;
      // Wrap smoothly into [-halfSpan, +halfSpan)
      const dx = (((raw % totalSpan) + totalSpan + halfSpan) % totalSpan) - halfSpan;

      // Before (Left, dx < 0) -> Middle Transition -> After (Right, dx > 0)
      const reveal = Math.max(0, Math.min(1, 0.5 + dx / metrics.cardWidth));

      el.style.transform = `translate3d(calc(${dx.toFixed(2)}px - 50%), 0px, 0)`;
      el.style.setProperty("--after-reveal", reveal.toFixed(4));

      const nextPhase = reveal >= 0.5 ? "enhanced" : "raw";
      if (el.dataset.phase !== nextPhase) {
        el.dataset.phase = nextPhase;
      }

      const nextZ = String(100 - Math.min(90, Math.round(Math.abs(dx / step) * 10)));
      if (el.style.zIndex !== nextZ) {
        el.style.zIndex = nextZ;
      }

      const nextPointer = Math.abs(dx) < halfSpan - step * 0.55 ? "auto" : "none";
      if (el.style.pointerEvents !== nextPointer) {
        el.style.pointerEvents = nextPointer;
      }

      // Reset any manually clicked flip state when a slot wraps invisibly offscreen
      const prevDx = prevDxRef.current[i];
      if (prevDx !== undefined && Math.abs(dx - prevDx) > halfSpan) {
        el.dispatchEvent(new CustomEvent("arc-wrap-reset"));
      }
      prevDxRef.current[i] = dx;
    }
  }, [slots.length, metrics]);

  useEffect(() => {
    const step = metrics.cardWidth + metrics.gap;
    if (offsetRef.current === 0 && slots.length > 0) {
      offsetRef.current = -Math.floor(slots.length / 2) * step;
    }
    layoutSlots();
  }, [layoutSlots, metrics, slots.length]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let rafId = 0;
    let lastTime = performance.now();

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    observer.observe(el);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const shouldRun =
        isVisibleRef.current &&
        !document.hidden &&
        !reducedMotionRef.current &&
        !dragStateRef.current.active;

      if (shouldRun) {
        const paused = isHoveredRef.current || isFocusedRef.current;
        const targetVel = paused ? 0 : speedPxPerSec;
        velocityRef.current += (targetVel - velocityRef.current) * Math.min(1, dt * 7);

        if (Math.abs(velocityRef.current) > 0.08) {
          offsetRef.current += velocityRef.current * dt;
          layoutSlots();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    const onVisibilityChange = () => {
      lastTime = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [layoutSlots, speedPxPerSec]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      moved: false,
      axisLocked: e.pointerType === "mouse" ? "horizontal" : "none",
    };
    suppressClickRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const totalDx = e.clientX - drag.startX;
    const totalDy = e.clientY - drag.startY;

    if (drag.axisLocked === "none") {
      if (Math.abs(totalDx) > 8 || Math.abs(totalDy) > 8) {
        drag.axisLocked = Math.abs(totalDx) >= Math.abs(totalDy) ? "horizontal" : "vertical";
      } else {
        return;
      }
    }

    if (drag.axisLocked === "vertical") {
      drag.active = false;
      return;
    }

    if (!drag.moved && Math.abs(totalDx) > 8) {
      drag.moved = true;
      suppressClickRef.current = true;
      setIsDragging(true);
    }

    if (drag.moved) {
      const deltaX = e.clientX - drag.lastX;
      drag.lastX = e.clientX;
      offsetRef.current += deltaX;
      velocityRef.current = 0;
      layoutSlots();
    }
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    drag.pointerId = null;
    if (drag.moved) {
      setIsDragging(false);
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        dragStateRef.current.active = false;
        suppressClickRef.current = false;
        setIsDragging(false);
      }}
      onFocusCapture={() => {
        isFocusedRef.current = true;
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          isFocusedRef.current = false;
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClickCapture={handleClickCapture}
      className={`relative w-screen left-1/2 -translate-x-1/2 h-[458px] sm:h-[472px] xl:h-[516px] 2xl:h-[556px] select-none touch-pan-y overflow-x-clip overflow-y-visible ${
        isDragging ? "cursor-grabbing" : "cursor-grab"
      }`}
    >
      {/* Center Before -> After vertical transition beam */}
      <div
        aria-hidden="true"
        style={{
          top: `${metrics.topOffsetPx - 8}px`,
          height: `${metrics.cardHeightPx + 16}px`,
        }}
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-[150] flex flex-col items-center"
      >
        <div className="w-2 h-2 rotate-45 border border-[#E07A5F] bg-[#2B0B12] shadow-[0_0_10px_rgba(224,122,95,0.75)] shrink-0" />
        <div className="relative flex-1 w-[2px] bg-gradient-to-b from-[#E07A5F] via-white/90 to-[#E07A5F] shadow-[0_0_16px_rgba(224,122,95,0.65)]">
          <div className="absolute inset-y-4 -left-3 w-6 bg-gradient-to-r from-rose-500/15 via-[#E07A5F]/20 to-emerald-400/15 blur-md" />
        </div>
        <div className="w-2 h-2 rotate-45 border border-[#E07A5F] bg-[#2B0B12] shadow-[0_0_10px_rgba(224,122,95,0.75)] shrink-0" />
      </div>

      {/* Left & right atmospheric edge fades blending into #2B0B12 section ground */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 lg:w-36 xl:w-44 2xl:w-56 z-[200] bg-gradient-to-r from-[#2B0B12] via-[#2B0B12]/70 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 lg:w-36 xl:w-44 2xl:w-56 z-[200] bg-gradient-to-l from-[#2B0B12] via-[#2B0B12]/70 to-transparent"
      />

      {slots.map((slot, slotIdx) => (
        <div
          key={`${slot.cycle}-${slot.itemIndex}`}
          ref={(el) => {
            slotRefs.current[slotIdx] = el;
          }}
          data-phase="raw"
          style={{
            width: `${metrics.cardWidth}px`,
            top: `${metrics.topOffsetPx}px`,
            left: "50%",
            willChange: "transform",
            transformOrigin: "center center",
          }}
          className="group/slot absolute"
        >
          {renderCard(slot.item, slotIdx)}
        </div>
      ))}
    </div>
  );
}
