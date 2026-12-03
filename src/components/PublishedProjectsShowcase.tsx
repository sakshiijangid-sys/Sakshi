import React, { useCallback, useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { ExternalLink } from "lucide-react";
import { TextRotate, type TextRotateRef } from "./ui/text-rotate";
import CssImageStacking from "./ui/css-image-stacking";

export interface PublishedProjectItem {
  id: string;
  img: string;
  url: string;
  title: string;
  desc: string;
  stack: string[];
}

interface ScrollCardProps {
  key?: React.Key;
  index: number;
  project: PublishedProjectItem;
  isActive: boolean;
  onEnterView: (index: number) => void;
  cardRef: (el: HTMLDivElement | null) => void;
}

function ScrollProjectCard({
  index,
  project,
  isActive,
  cardRef,
}: Omit<ScrollCardProps, "onEnterView">) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(triggerRef, {
    margin: "-30% 0px -30% 0px",
  });

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      triggerRef.current = node;
      cardRef(node);
    },
    [cardRef]
  );

  return (
    <div
      ref={setRefs}
      className="min-h-[320px] sm:min-h-[380px] md:min-h-[48vh] flex items-center"
    >
      <a
        href={project.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${project.title} live project`}
        className={`group block w-full rounded-2xl overflow-hidden bg-white transition-opacity duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8C2D40] ${
          isActive || isInView
            ? isActive
              ? "opacity-100"
              : "opacity-90 hover:opacity-100"
            : "opacity-80 hover:opacity-100"
        }`}
      >
        <div className="relative w-full aspect-[4/3] bg-white p-3 sm:p-4 overflow-hidden flex items-center justify-center">
          <img
            src={project.img}
            alt={project.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            referrerPolicy="no-referrer"
          />
        </div>
      </a>
    </div>
  );
}

export default function PublishedProjectsShowcase({
  projects,
}: {
  projects: PublishedProjectItem[];
}) {
  const textRotateRef = useRef<TextRotateRef>(null);
  const cardElsRef = useRef<Array<HTMLDivElement | null>>([]);
  const activeIndexRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 768;
  });

  const syncToIndex = useCallback((nextIndex: number) => {
    if (nextIndex === activeIndexRef.current) return;
    activeIndexRef.current = nextIndex;
    setActiveIndex(nextIndex);
    textRotateRef.current?.jumpTo(nextIndex);
  }, []);

  useEffect(() => {
    const checkViewport = () => {
      setIsMobileViewport(window.innerWidth < 768);
    };
    checkViewport();
    window.addEventListener("resize", checkViewport, { passive: true });
    return () => window.removeEventListener("resize", checkViewport);
  }, []);

  useEffect(() => {
    let rafId = 0;

    const updateClosestCard = () => {
      rafId = 0;
      const focalY = window.innerHeight * 0.45;
      let bestIndex = activeIndexRef.current;
      let bestDistance = Infinity;
      let hasVisibleCard = false;

      cardElsRef.current.forEach((el, idx) => {
        if (!el || el.offsetParent === null) return;
        hasVisibleCard = true;
        const rect = el.getBoundingClientRect();
        const centerY = rect.top + rect.height / 2;
        const distance = Math.abs(centerY - focalY);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = idx;
        }
      });

      if (hasVisibleCard) {
        syncToIndex(bestIndex);
      }
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(updateClosestCard);
    };

    updateClosestCard();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [syncToIndex, projects.length]);

  const handleSelectProject = (index: number) => {
    syncToIndex(index);
    cardElsRef.current[index]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const activeProject = projects[activeIndex] ?? projects[0];
  const titles = projects.map((p) => p.title);

  return (
    <div className="w-full relative">
      {/* Mobile CSS Sticky Image Stacking animation */}
      <div className="md:hidden">
        <CssImageStacking
          items={projects}
          useLenisScroll={isMobileViewport}
        />
      </div>

      <div className="hidden md:grid md:grid-cols-12 gap-8 md:gap-12 lg:gap-16 items-start">
        {/* Left Column: Vertically scrolling project cards offset downward to align with the sticky title */}
        <div className="md:col-span-6 mt-6 md:mt-20 pt-2 md:pt-6 space-y-10 md:space-y-20">
          {projects.map((project, index) => (
            <ScrollProjectCard
              key={project.id}
              index={index}
              project={project}
              isActive={activeIndex === index}
              cardRef={(el) => {
                cardElsRef.current[index] = el;
              }}
            />
          ))}
        </div>

        {/* Right Column: Sticky TextRotate & editorial details synced to scroll */}
        <div className="hidden md:flex md:col-span-6 md:sticky md:top-32 md:min-h-[48vh] flex-col justify-center py-6">
          <div className="flex items-center justify-between border-b border-stone-200 pb-4 mb-8">
            <span className="text-xs font-mono tabular-nums font-semibold tracking-wider text-stone-500">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(projects.length).padStart(2, "0")}
            </span>

            <div className="flex items-center gap-3">
              {projects.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectProject(idx)}
                  aria-label={`Jump to ${p.title}`}
                  className={`text-xs font-mono tabular-nums pb-1 transition-colors cursor-pointer border-b-2 ${
                    activeIndex === idx
                      ? "text-[#8C2D40] border-[#8C2D40] font-bold"
                      : "text-stone-400 border-transparent hover:text-stone-700"
                  }`}
                >
                  {String(idx + 1).padStart(2, "0")}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-[96px] lg:min-h-[120px] flex items-start">
            <TextRotate
              ref={textRotateRef}
              texts={titles}
              mainClassName="text-3xl lg:text-5xl font-extrabold tracking-tight text-[#1C1917] w-full flex pt-1 leading-[1.12]"
              splitLevelClassName="overflow-hidden pb-2"
              staggerFrom="first"
              animatePresenceMode="wait"
              loop={false}
              auto={false}
              staggerDuration={0.005}
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -50 }}
              transition={{ type: "spring", duration: 0.6, bounce: 0 }}
            />
          </div>

          <p className="text-stone-600 text-base lg:text-lg leading-relaxed mt-5 mb-5 max-w-xl">
            {activeProject.desc}
          </p>

          <div className="text-xs font-mono text-stone-500 mb-8">
            {activeProject.stack.join(" · ")}
          </div>

          <div>
            <a
              href={activeProject.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#581C24] hover:text-[#8C2D40] transition-colors group"
            >
              <span className="border-b border-[#581C24]/40 group-hover:border-[#8C2D40] pb-0.5">
                Inspect Live Project
              </span>
              <ExternalLink
                size={16}
                className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
