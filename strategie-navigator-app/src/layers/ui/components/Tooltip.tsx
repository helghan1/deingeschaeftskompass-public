import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const [isBelow, setIsBelow] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = () => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const viewportPadding = 16;
    const center = rect.left + rect.width / 2;
    const tooltipHalfWidth = (tooltipRef.current?.getBoundingClientRect().width ?? 0) / 2;
    const minLeft = viewportPadding + tooltipHalfWidth;
    const maxLeft = window.innerWidth - viewportPadding - tooltipHalfWidth;
    const left = tooltipHalfWidth
      ? Math.min(maxLeft, Math.max(minLeft, center))
      : Math.min(window.innerWidth - viewportPadding, Math.max(viewportPadding, center));
    const tooltipHeight = tooltipRef.current?.getBoundingClientRect().height ?? 120;
    const below = rect.top - tooltipHeight - 12 < viewportPadding;
    setPosition({ left, top: below ? rect.bottom + 12 : rect.top - 12 });
    setIsBelow(below);
  };

  useEffect(() => {
    if (!isVisible) return;
    const frame = window.requestAnimationFrame(updatePosition);
    return () => window.cancelAnimationFrame(frame);
  }, [isVisible, content]);

  useEffect(() => {
    if (!isVisible) return;

    const handleViewportChange = () => updatePosition();
    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [isVisible]);

  return (
    <div
      ref={wrapperRef}
      className="relative inline-block"
      tabIndex={0}
      onMouseEnter={() => {
        updatePosition();
        setIsVisible(true);
      }}
      onMouseMove={updatePosition}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={() => {
        updatePosition();
        setIsVisible(true);
      }}
      onBlur={() => setIsVisible(false)}
    >
      {children}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isVisible && (
              <motion.div
                ref={tooltipRef}
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 5, scale: 0.98 }}
                role="tooltip"
                className="fixed z-[10000] w-[min(320px,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] px-3 py-2 bg-slate-950/95 border border-white/10 rounded-2xl shadow-2xl text-xs sm:text-sm leading-5 sm:leading-6 text-slate-100 font-medium pointer-events-none whitespace-pre-line break-all"
                style={{
                  left: window.innerWidth < 640 ? 16 : position.left,
                  right: window.innerWidth < 640 ? 16 : undefined,
                  top: position.top,
                  width: window.innerWidth < 640 ? "auto" : undefined,
                  transform: `translate(${window.innerWidth < 640 ? "0" : "-50%"}, ${isBelow ? "0" : "-100%"})`,
                }}
              >
                {content}
                <div
                  className={`absolute left-1/2 -translate-x-1/2 border-8 border-transparent ${
                    isBelow ? "bottom-full border-b-slate-950" : "top-full border-t-slate-950"
                  }`}
                />
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
};
