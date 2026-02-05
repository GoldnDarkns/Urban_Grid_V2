"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * 7×7 grid of dots; each frame is an array of indices (0–48) that are "active".
 * DotLoader animates through frames at `duration` ms, optionally calling onComplete after repeatCount cycles.
 */
export function DotLoader({
  frames,
  isPlaying = true,
  duration = 100,
  dotClassName,
  className,
  repeatCount = -1,
  onComplete,
  ...props
}) {
  const gridRef = useRef(null);
  const currentIndex = useRef(0);
  const repeats = useRef(0);
  const interval = useRef(null);

  const applyFrameToDots = useCallback(
    (dots, frameIndex) => {
      const frame = frames[frameIndex];
      if (!frame) return;
      dots.forEach((dot, index) => {
        dot.classList.toggle("active", frame.includes(index));
      });
    },
    [frames]
  );

  useEffect(() => {
    currentIndex.current = 0;
    repeats.current = 0;
  }, [frames]);

  useEffect(() => {
    if (isPlaying) {
      if (currentIndex.current >= frames.length) {
        currentIndex.current = 0;
      }
      const dotElements = gridRef.current?.children;
      if (!dotElements) return;
      const dots = Array.from(dotElements);
      interval.current = setInterval(() => {
        applyFrameToDots(dots, currentIndex.current);
        if (currentIndex.current + 1 >= frames.length) {
          if (repeatCount !== -1 && repeats.current + 1 >= repeatCount) {
            clearInterval(interval.current);
            onComplete?.();
          }
          repeats.current += 1;
        }
        currentIndex.current = (currentIndex.current + 1) % frames.length;
      }, duration);
    } else {
      if (interval.current) clearInterval(interval.current);
    }
    return () => {
      if (interval.current) clearInterval(interval.current);
    };
  }, [frames, isPlaying, applyFrameToDots, duration, repeatCount, onComplete]);

  const baseDotClass = "dot-flow-dot";
  const dotClasses = [baseDotClass, dotClassName].filter(Boolean).join(" ");

  return (
    <div
      ref={gridRef}
      className={`dot-loader-grid ${className || ""}`}
      {...props}
    >
      {Array.from({ length: 49 }).map((_, i) => (
        <div key={i} className={dotClasses} />
      ))}
    </div>
  );
}
