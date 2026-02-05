import React, { useEffect, useRef, useState, useCallback } from 'react';

// Suppress Three.js warnings about multiple instances
if (typeof window !== 'undefined') {
  window.__THREE_DEVTOOLS__ = { dispatchEvent: () => {} };
}

// Helper for random colors
const randomColors = (count) => {
  return new Array(count)
    .fill(0)
    .map(() => '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'));
};

/**
 * TubesBackground (Neon Flow): canvas background with tubes/cursor effect reacting to mouse.
 * Loads threejs-components tubes1 from CDN. Use as full-page background (no children) or wrap content.
 * 
 * The tubes automatically react to mouse/cursor movement - this is handled by the threejs-components library.
 * Click anywhere to randomize colors (when enableClickInteraction is true).
 */
export function TubesBackground({
  children,
  className = '',
  enableClickInteraction = true,
  /** When true, renders as fixed full-viewport background behind app (like TronBackground). */
  asBackground = false,
  /** Called when the CDN script fails to load so parent can show a fallback (e.g. TronBackground). */
  onLoadFailed,
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const tubesRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    let cleanup;

    const initTubes = async () => {
      if (!canvasRef.current) return;

      try {
        let TubesCursor;
        try {
          const module = await import(
            /* webpackIgnore: true */
            'https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js'
          );
          TubesCursor = module?.default;
        } catch (importErr) {
          // Dynamic import often fails (CORS / UMD). Try loading via script tag.
          TubesCursor = await new Promise((resolve, reject) => {
            if (typeof window === 'undefined') {
              reject(new Error('No window'));
              return;
            }
            const existing = document.querySelector('script[data-tubes-cursor]');
            if (existing) {
              resolve(window.TubesCursor || window.Tubes1Cursor || null);
              return;
            }
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js';
            script.async = true;
            script.dataset.tubesCursor = '1';
            script.onload = () => {
              const fn = window.TubesCursor || window.Tubes1Cursor || window.tubes1;
              resolve(fn || null);
            };
            script.onerror = () => reject(new Error('Script load failed'));
            document.head.appendChild(script);
          });
        }

        if (!mounted || !canvasRef.current) return;
        if (!TubesCursor || typeof TubesCursor !== 'function') {
          throw new Error('TubesCursor not found');
        }

        // Initialize with theme-matching colors (green, cyan, purple tones)
        const app = TubesCursor(canvasRef.current, {
          tubes: {
            colors: ['#f967fb', '#53bc28', '#6958d5'],
            lights: {
              intensity: 200,
              colors: ['#83f36e', '#fe8a2e', '#ff008a', '#60aed5'],
            },
          },
        });

        tubesRef.current = app;
        setIsLoaded(true);

        // The library handles resize internally
        cleanup = () => {
          // Cleanup if needed
        };
      } catch (error) {
        console.error('Failed to load TubesCursor:', error);
        if (typeof onLoadFailed === 'function') onLoadFailed();
      }
    };

    initTubes();

    return () => {
      mounted = false;
      if (cleanup) cleanup();
    };
  }, [onLoadFailed]);

  // Handle click to randomize colors
  const handleClick = useCallback(() => {
    if (!enableClickInteraction || !tubesRef.current) return;
    const colors = randomColors(3);
    const lightsColors = randomColors(4);
    if (tubesRef.current.tubes) {
      if (typeof tubesRef.current.tubes.setColors === 'function') {
        tubesRef.current.tubes.setColors(colors);
      }
      if (typeof tubesRef.current.tubes.setLightsColors === 'function') {
        tubesRef.current.tubes.setLightsColors(lightsColors);
      }
    }
  }, [enableClickInteraction]);

  // Set up global click listener for background mode
  useEffect(() => {
    if (!asBackground || !enableClickInteraction) return;
    
    const handleGlobalClick = (e) => {
      // Only randomize on background clicks (not on interactive elements)
      const target = e.target;
      const isInteractive = target.closest('button, a, input, select, textarea, [role="button"], .clickable, nav');
      if (!isInteractive) {
        handleClick();
      }
    };

    document.addEventListener('click', handleGlobalClick);
    return () => document.removeEventListener('click', handleGlobalClick);
  }, [asBackground, enableClickInteraction, handleClick]);

  const baseClass = 'relative w-full h-full min-h-[400px] overflow-hidden';
  const combinedClass = [baseClass, className].filter(Boolean).join(' ');

  if (asBackground) {
    // When used as background, canvas needs pointer-events: auto to track mouse
    // but the container should not block clicks on the UI above
    return (
      <div
        ref={containerRef}
        className={`tubes-background ${combinedClass}`}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          zIndex: -100,
          minHeight: '100vh',
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            display: 'block',
            touchAction: 'none',
            // The canvas itself handles mouse tracking through the library
            // pointerEvents stays auto so the library can track cursor
          }}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={combinedClass}
      onClick={handleClick}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
        style={{ touchAction: 'none' }}
      />
      {children != null && (
        <div className="relative z-10 w-full h-full pointer-events-none">
          {children}
        </div>
      )}
    </div>
  );
}

export default TubesBackground;
