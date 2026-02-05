import React, { useRef, useState, useEffect } from 'react';
import { useScroll, useTransform, motion, useInView } from 'framer-motion';

/**
 * ContainerScroll: Creates a 3D scroll animation effect where content
 * rotates and scales as it comes into view.
 */
export const ContainerScroll = ({
  titleComponent,
  children,
  className = '',
  compact = false,
}) => {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  const scaleDimensions = () => {
    return isMobile ? [0.7, 1] : [0.85, 1];
  };

  const rotate = useTransform(scrollYProgress, [0, 0.5], [20, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.5], scaleDimensions());
  const translate = useTransform(scrollYProgress, [0, 0.5], [100, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.3], [0.2, 1]);

  return (
    <div
      ref={containerRef}
      className={`container-scroll-wrapper ${className}`}
      style={{ 
        perspective: '1500px',
        perspectiveOrigin: 'center center',
      }}
    >
      <div style={{ width: '100%', position: 'relative', padding: '2rem 0' }}>
        {titleComponent && (
          <Header translate={translate} opacity={opacity} titleComponent={titleComponent} />
        )}
        <Card rotate={rotate} scale={scale} opacity={opacity}>
          {children}
        </Card>
      </div>
    </div>
  );
};

export const Header = ({ translate, opacity, titleComponent }) => {
  return (
    <motion.div
      style={{
        translateY: translate,
        opacity,
      }}
    >
      {titleComponent}
    </motion.div>
  );
};

export const Card = ({
  rotate,
  scale,
  opacity,
  children,
}) => {
  return (
    <motion.div
      style={{
        rotateX: rotate,
        scale,
        opacity,
        transformOrigin: 'center top',
      }}
    >
      {children}
    </motion.div>
  );
};

/**
 * ScrollSection: A simpler scroll animation wrapper for individual sections.
 * More visible animation with translateY and opacity.
 */
export const ScrollSection = ({
  children,
  className = '',
}) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: false, margin: "-100px" });
  
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 80, scale: 0.92 }}
      animate={isInView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 80, scale: 0.92 }}
      transition={{ 
        duration: 0.8, 
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * ScrollReveal3D: Full 3D rotation reveal effect for hero/feature sections
 * More pronounced animation for better visibility
 */
export const ScrollReveal3D = ({
  children,
  className = '',
  rotateAmount = 25,
}) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: false, margin: "-50px" });
  
  return (
    <div 
      ref={ref}
      className={`scroll-reveal-3d-wrapper ${className}`}
      style={{ 
        perspective: '1500px',
        perspectiveOrigin: 'center center',
      }}
    >
      <motion.div
        initial={{ 
          rotateX: rotateAmount, 
          opacity: 0.1, 
          scale: 0.85,
          y: 100,
        }}
        animate={isInView ? { 
          rotateX: 0, 
          opacity: 1, 
          scale: 1,
          y: 0,
        } : { 
          rotateX: rotateAmount, 
          opacity: 0.1, 
          scale: 0.85,
          y: 100,
        }}
        transition={{ 
          duration: 0.9, 
          ease: [0.25, 0.46, 0.45, 0.94],
        }}
        style={{
          transformOrigin: 'center top',
          transformStyle: 'preserve-3d',
        }}
        className="scroll-reveal-3d-content"
      >
        {children}
      </motion.div>
    </div>
  );
};

/**
 * FadeInSection: Simple fade in animation when scrolling
 */
export const FadeInSection = ({
  children,
  className = '',
  direction = 'up', // 'up', 'down', 'left', 'right'
}) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: false, margin: "-80px" });
  
  const directionMap = {
    up: { y: 60 },
    down: { y: -60 },
    left: { x: 60 },
    right: { x: -60 },
  };
  
  const initialPos = directionMap[direction] || directionMap.up;
  
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, ...initialPos }}
      animate={isInView ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, ...initialPos }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export default ContainerScroll;
