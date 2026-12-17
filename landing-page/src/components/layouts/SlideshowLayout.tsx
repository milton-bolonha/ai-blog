"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";

interface SlideshowLayoutProps {
  children: React.ReactNode;
  mode: "vertical" | "horizontal";
  currentSlide: number;
  onSlideChange: (index: number) => void;
  sections?: string[];
}

export function SlideshowLayout({
  children,
  mode,
  currentSlide,
  onSlideChange,
  sections,
}: SlideshowLayoutProps) {
  const childrenArray = React.Children.toArray(children);
  const totalSlides = childrenArray.length;
  const lastWheelAt = useRef(-Infinity);

  useEffect(() => {
    if (mode !== "horizontal") return;

    function go(delta: number) {
      const index = currentSlide + delta;
      if (index >= 0 && index < totalSlides) onSlideChange(index);
    }

    function wheel(event: WheelEvent) {
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.max(50, Math.abs(event.deltaY))) return;
      if (event.cancelable) event.preventDefault();
      if (event.timeStamp - lastWheelAt.current < 800) return;
      lastWheelAt.current = event.timeStamp;
      go(Math.sign(event.deltaX));
    }

    function keydown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest("input, textarea, select"))) return;
      const directions: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      const delta = directions[event.key];
      if (!delta) return;
      event.preventDefault();
      go(delta);
    }

    window.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", keydown);
    return () => {
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", keydown);
    };
  }, [mode, currentSlide, onSlideChange, totalSlides]);

  if (mode === "vertical") return <div className="flex flex-col min-h-screen">{children}</div>;

  return (
    <div className="relative h-screen w-screen overflow-clip bg-black">
      <motion.div
        className="flex h-full"
        animate={{ x: `-${currentSlide * 100}vw` }}
        transition={{ type: "tween", ease: [0.645, 0.045, 0.355, 1], duration: 0.8 }}
        style={{ width: `${totalSlides * 100}vw` }}
      >
        {childrenArray.map((child, index) => (
          <div key={sections?.[index] ?? index}
            inert={index !== currentSlide}
            className="relative h-screen w-screen flex-shrink-0 overflow-y-auto overflow-x-hidden"
            style={{ paddingBottom: index > 0 && sections?.[index] !== "sobre" ? 100 : 0 }}
          >
            {child}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
