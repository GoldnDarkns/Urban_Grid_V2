import { GlowingEffect } from './GlowingEffect';

/**
 * GlowingCard: A card wrapper with mouse-following glow effect.
 * 
 * Usage:
 * <GlowingCard className="your-classes">
 *   <div>Your card content here</div>
 * </GlowingCard>
 * 
 * Props:
 * - children: Card content
 * - className: Additional classes for the wrapper
 * - spread: Glow spread (default: 40)
 * - proximity: How close mouse needs to be to activate (default: 64)
 * - borderWidth: Glowing border width (default: 2)
 * - disabled: Disable the effect (default: false)
 */
export function GlowingCard({
  children,
  className = '',
  spread = 40,
  proximity = 64,
  borderWidth = 2,
  disabled = false,
  style = {},
}) {
  return (
    <div
      className={`glowing-card-wrapper ${className}`}
      style={{
        position: 'relative',
        borderRadius: 'inherit',
        ...style,
      }}
    >
      <GlowingEffect
        spread={spread}
        glow={true}
        disabled={disabled}
        proximity={proximity}
        inactiveZone={0.01}
        borderWidth={borderWidth}
      />
      {children}
    </div>
  );
}

export default GlowingCard;
