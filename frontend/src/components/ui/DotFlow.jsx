"use client";

import { useEffect, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { DotLoader } from "./DotLoader";

/**
 * items: array of { title: string, frames: number[][], duration?: number, repeatCount?: number }
 * Shows DotLoader + cycling text; text animates (blur/slide) when switching. Theme-aware styling.
 */
export function DotFlow({ items, className }) {
  const containerRef = useRef(null);
  const textRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [textIndex, setTextIndex] = useState(0);
  const { contextSafe } = useGSAP();

  useEffect(() => {
    if (!containerRef.current || !textRef.current) return;
    const newWidth = textRef.current.offsetWidth + 1;
    gsap.to(containerRef.current, {
      width: newWidth,
      duration: 0.5,
      ease: "power2.out",
    });
  }, [textIndex]);

  const next = contextSafe(() => {
    const el = containerRef.current;
    if (!el) return;
    gsap.to(el, {
      y: 20,
      opacity: 0,
      filter: "blur(8px)",
      duration: 0.5,
      ease: "power2.in",
      onComplete: () => {
        setTextIndex((prev) => (prev + 1) % items.length);
        gsap.fromTo(
          el,
          { y: -20, opacity: 0, filter: "blur(4px)" },
          {
            y: 0,
            opacity: 1,
            filter: "blur(0px)",
            duration: 0.7,
            ease: "power2.out",
          }
        );
      },
    });
    setIndex((prev) => (prev + 1) % items.length);
  });

  if (!items?.length) return null;

  const current = items[index] || items[0];
  const textItem = items[textIndex] || items[0];

  return (
    <div className={`dot-flow-wrapper ${className || ""}`}>
      <DotLoader
        frames={current.frames}
        onComplete={next}
        className="dot-flow-loader-grid"
        repeatCount={current.repeatCount ?? 1}
        duration={current.duration ?? 150}
        dotClassName="dot-flow-dot-theme"
      />
      <div ref={containerRef} className="dot-flow-text-container">
        <div ref={textRef} className="dot-flow-text">
          {textItem.title}
        </div>
      </div>
      <style>{`
        .dot-flow-wrapper {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.75rem 1rem;
          border-radius: 12px;
          background: var(--bg-secondary, rgba(8, 12, 20, 0.7));
          border: 1px solid var(--border-color, rgba(0, 212, 255, 0.25));
          box-shadow: var(--shadow-glow, 0 0 20px rgba(0, 255, 136, 0.15));
        }
        .dot-flow-loader-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 2px;
          flex-shrink: 0;
        }
        .dot-flow-dot-theme {
          width: 6px;
          height: 6px;
          border-radius: 2px;
          background: rgba(0, 212, 255, 0.2);
          transition: background 0.15s ease;
        }
        .dot-flow-dot-theme.active {
          background: var(--accent-primary, #00ff88);
          box-shadow: 0 0 8px var(--accent-primary, #00ff88);
        }
        .dot-flow-text-container {
          overflow: hidden;
          position: relative;
        }
        .dot-flow-text {
          display: inline-block;
          font-size: 1rem;
          font-weight: 600;
          white-space: nowrap;
          color: var(--text-primary, #fff);
          font-family: var(--font-sans);
        }
      `}</style>
    </div>
  );
}
