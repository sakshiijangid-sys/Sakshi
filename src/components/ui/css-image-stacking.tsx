"use client";

import React, { useEffect, useRef } from "react";
import { ReactLenis } from "lenis/react";
import { ExternalLink } from "lucide-react";

export interface CssImageStackingItem {
  id: string;
  img: string;
  url: string;
  title: string;
  desc?: string;
  stack?: string[];
}

export interface CssImageStackingProps {
  items?: CssImageStackingItem[];
  onActiveIndexChange?: (index: number) => void;
  useLenisScroll?: boolean;
  className?: string;
}

const DEFAULT_STACKING_ITEMS: CssImageStackingItem[] = [
  {
    id: "stack-1",
    img: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1000&q=80",
    url: "#projects",
    title: "Architecture & State",
    desc: "Modular frontend layout with predictable state synchronization.",
    stack: ["React", "TypeScript"],
  },
  {
    id: "stack-2",
    img: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1000&q=80",
    url: "#projects",
    title: "Interactive Simulation",
    desc: "Responsive visualization built for clear real-world inspection.",
    stack: ["TailwindCSS", "Motion"],
  },
  {
    id: "stack-3",
    img: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80",
    url: "#projects",
    title: "Production Delivery",
    desc: "End-to-end deployment tuned for speed and reliability.",
    stack: ["Vite", "Node.js"],
  },
];

export default function CssImageStacking({
  items,
  onActiveIndexChange,
  useLenisScroll = true,
  className = "",
}: CssImageStackingProps) {
  const list = items && items.length > 0 ? items : DEFAULT_STACKING_ITEMS;
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lastReportedRef = useRef(0);

  useEffect(() => {
    if (!onActiveIndexChange) return;

    let rafId = 0;

    const updateActive = () => {
      rafId = 0;
      const triggerY = window.innerHeight * 0.45;
      let activeIdx = 0;

      slotRefs.current.forEach((el, idx) => {
        if (!el || el.offsetParent === null) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerY) {
          activeIdx = idx;
        }
      });

      if (activeIdx !== lastReportedRef.current) {
        lastReportedRef.current = activeIdx;
        onActiveIndexChange(activeIdx);
      }
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(updateActive);
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [onActiveIndexChange, list.length]);

  const stackContent = (
    <div className={`w-full relative pb-12 ${className}`}>
      {list.map((item, index) => {
        const widthStep =
          list.length > 1 ? (index / (list.length - 1)) * 16 : 16;
        const widthPercent = Math.round((84 + widthStep) * 10) / 10;
        const stickyTopPx = 84 + index * 14;

        return (
          <div
            key={item.id}
            ref={(el) => {
              slotRefs.current[index] = el;
            }}
            className="sticky w-full mb-10 last:mb-0"
            style={{
              top: `${stickyTopPx}px`,
              zIndex: index + 1,
            }}
          >
            <figure className="w-full flex items-center justify-center">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${item.title} live project`}
                style={{ width: `${widthPercent}%` }}
                className={`group block rounded-2xl overflow-hidden bg-white transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8C2D40] ${
                  index > 0
                    ? "[box-shadow:0_-10px_24px_-4px_rgba(28,25,23,0.18),0_4px_12px_-2px_rgba(28,25,23,0.08)]"
                    : "[box-shadow:0_4px_16px_-2px_rgba(28,25,23,0.08)]"
                }`}
              >
                <div className="relative w-full aspect-[4/3] bg-white p-3 overflow-hidden flex items-center justify-center">
                  <img
                    src={item.img}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="px-4 pb-4 pt-2.5 bg-white">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-base font-bold text-[#1C1917] tracking-tight truncate">
                      {item.title}
                    </h3>
                    <ExternalLink size={15} className="text-[#8C2D40] shrink-0" />
                  </div>
                  {item.desc && (
                    <p className="text-xs text-stone-600 leading-relaxed mb-2">
                      {item.desc}
                    </p>
                  )}
                  {item.stack && item.stack.length > 0 && (
                    <p className="text-[11px] font-mono text-stone-500">
                      {item.stack.join(" · ")}
                    </p>
                  )}
                </div>
              </a>
            </figure>
          </div>
        );
      })}
    </div>
  );

  if (!useLenisScroll) {
    return stackContent;
  }

  return (
    <ReactLenis root options={{ lerp: 0.1, smoothWheel: true, anchors: true }}>
      {stackContent}
    </ReactLenis>
  );
}
