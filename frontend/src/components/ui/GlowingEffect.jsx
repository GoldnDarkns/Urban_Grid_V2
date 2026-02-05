import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';

/**
 * GlowingEffect: A glowing border effect that follows mouse cursor.
 * Wrap any card/container with this component for an interactive glow effect.
 * 
 * Usage:
 * <div style={{ position: 'relative' }}>
 *   <GlowingEffect spread={40} glow={true} disabled={false} proximity={64} />
 *   <div style={{ position: 'relative', zIndex: 1 }}>Your content</div>
 * </div>
 */
const GlowingEffect = memo(function GlowingEffect({
  blur = 0,
  inactiveZone = 0.01,
  proximity = 64,
  spread = 40,
  variant = 'default',
  glow = true,
  movementDuration = 0.5,
  borderWidth = 2,
  disabled = false,
  colors = ['#dd7bbb', '#d79f1e', '#5a922c', '#4c7894', '#00d4ff', '#00ff88'],
}) {
  const containerRef = useRef(null);
  const lastPosition = useRef({ x: 0, y: 0 });
  const animationFrameRef = useRef(0);
  const [isActive, setIsActive] = useState(false);

  const handleMove = useCallback(
    (e) => {
      if (!containerRef.current || disabled) return;

      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      animationFrameRef.current = requestAnimationFrame(() => {
        const element = containerRef.current;
        if (!element) return;

        const { left, top, width, height } = element.getBoundingClientRect();
        const mouseX = e?.clientX ?? e?.x ?? lastPosition.current.x;
        const mouseY = e?.clientY ?? e?.y ?? lastPosition.current.y;

        if (e) {
          lastPosition.current = { x: mouseX, y: mouseY };
        }

        const center = [left + width * 0.5, top + height * 0.5];
        const distanceFromCenter = Math.hypot(
          mouseX - center[0],
          mouseY - center[1]
        );
        const inactiveRadius = 0.5 * Math.min(width, height) * inactiveZone;

        if (distanceFromCenter < inactiveRadius) {
          element.style.setProperty('--active', '0');
          setIsActive(false);
          return;
        }

        const isNearby =
          mouseX > left - proximity &&
          mouseX < left + width + proximity &&
          mouseY > top - proximity &&
          mouseY < top + height + proximity;

        element.style.setProperty('--active', isNearby ? '1' : '0');
        setIsActive(isNearby);

        if (!isNearby) return;

        const currentAngle =
          parseFloat(element.style.getPropertyValue('--start')) || 0;
        let targetAngle =
          (180 * Math.atan2(mouseY - center[1], mouseX - center[0])) /
            Math.PI +
          90;

        const angleDiff = ((targetAngle - currentAngle + 180) % 360) - 180;
        const newAngle = currentAngle + angleDiff;

        animate(currentAngle, newAngle, {
          duration: movementDuration,
          ease: [0.16, 1, 0.3, 1],
          onUpdate: (value) => {
            if (element) {
              element.style.setProperty('--start', String(value));
            }
          },
        });
      });
    },
    [inactiveZone, proximity, movementDuration, disabled]
  );

  useEffect(() => {
    if (disabled) return;

    const handleScroll = () => handleMove();
    const handlePointerMove = (e) => handleMove(e);

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    });
    document.addEventListener('mousemove', handlePointerMove, {
      passive: true,
    });

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mousemove', handlePointerMove);
    };
  }, [handleMove, disabled]);

  if (disabled) {
    return null;
  }

  const gradient = variant === 'white'
    ? `repeating-conic-gradient(from 236.84deg at 50% 50%, #ffffff, #ffffff 20%)`
    : `radial-gradient(circle, ${colors[0]} 10%, transparent 20%),
       radial-gradient(circle at 40% 40%, ${colors[1]} 5%, transparent 15%),
       radial-gradient(circle at 60% 60%, ${colors[2]} 10%, transparent 20%), 
       radial-gradient(circle at 40% 60%, ${colors[3]} 10%, transparent 20%),
       repeating-conic-gradient(
         from calc(var(--start, 0) * 1deg) at 50% 50%,
         ${colors[0]} 0%,
         ${colors[1]} 8%,
         ${colors[2]} 16%, 
         ${colors[3]} 24%,
         ${colors[4] || colors[0]} 32%,
         ${colors[5] || colors[1]} 40%,
         ${colors[0]} 50%
       )`;

  return (
    <>
      <style>{`
        .glowing-effect-container {
          position: absolute;
          inset: -${borderWidth}px;
          border-radius: inherit;
          pointer-events: none;
          overflow: hidden;
          z-index: 0;
        }
        
        .glowing-effect-glow {
          position: absolute;
          inset: 0;
          border-radius: inherit;
          filter: ${blur > 0 ? `blur(${blur}px)` : 'none'};
        }
        
        .glowing-effect-border {
          position: absolute;
          inset: 0;
          border-radius: inherit;
          border: ${borderWidth}px solid transparent;
          background: ${gradient};
          background-attachment: fixed;
          background-size: 200% 200%;
          -webkit-mask: 
            linear-gradient(#000 0 0) content-box, 
            conic-gradient(
              from calc((var(--start, 0) - ${spread}) * 1deg),
              transparent 0deg,
              #fff ${spread}deg,
              #fff ${spread * 2}deg,
              transparent ${spread * 3}deg
            );
          mask: 
            linear-gradient(#000 0 0) content-box, 
            conic-gradient(
              from calc((var(--start, 0) - ${spread}) * 1deg),
              transparent 0deg,
              #fff ${spread}deg,
              #fff ${spread * 2}deg,
              transparent ${spread * 3}deg
            );
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: var(--active, 0);
          transition: opacity 0.3s ease;
        }
        
        .glowing-effect-outer-glow {
          position: absolute;
          inset: -${borderWidth * 3}px;
          border-radius: inherit;
          background: conic-gradient(
            from calc((var(--start, 0) - ${spread}) * 1deg),
            transparent 0deg,
            ${colors[4] || '#00d4ff'}40 ${spread}deg,
            ${colors[5] || '#00ff88'}40 ${spread * 2}deg,
            transparent ${spread * 3}deg
          );
          filter: blur(${borderWidth * 4}px);
          opacity: calc(var(--active, 0) * 0.6);
          transition: opacity 0.3s ease;
          pointer-events: none;
        }
      `}</style>
      <div
        ref={containerRef}
        className="glowing-effect-container"
        style={{
          '--start': '0',
          '--active': '0',
        }}
      >
        {glow && <div className="glowing-effect-outer-glow" />}
        <div className="glowing-effect-glow">
          <div className="glowing-effect-border" />
        </div>
      </div>
    </>
  );
});

export { GlowingEffect };
export default GlowingEffect;
