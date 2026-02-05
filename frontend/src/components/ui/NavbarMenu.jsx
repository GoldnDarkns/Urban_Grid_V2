import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

const transition = {
  type: "spring",
  mass: 0.5,
  damping: 11.5,
  stiffness: 100,
  restDelta: 0.001,
  restSpeed: 0.001,
};

/**
 * MenuItem - A navbar item that can have a dropdown menu with gradient hover effect
 */
export const MenuItem = ({
  setActive,
  active,
  item,
  children,
  icon: Icon,
  hasDropdown = true,
}) => {
  const isActive = active === item;
  const [isHovered, setIsHovered] = useState(false);
  const [dropdownAlign, setDropdownAlign] = useState('center');
  const containerRef = useRef(null);
  
  // Check if dropdown would overflow and adjust alignment
  useEffect(() => {
    if (isActive && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const dropdownWidth = 450; // Approximate max dropdown width
      
      // Check if centered dropdown would overflow right
      const centeredLeft = rect.left + (rect.width / 2) - (dropdownWidth / 2);
      const centeredRight = rect.left + (rect.width / 2) + (dropdownWidth / 2);
      
      if (centeredRight > viewportWidth - 20) {
        setDropdownAlign('right');
      } else if (centeredLeft < 20) {
        setDropdownAlign('left');
      } else {
        setDropdownAlign('center');
      }
    }
  }, [isActive]);
  
  return (
    <div 
      ref={containerRef}
      onMouseEnter={() => { setActive(item); setIsHovered(true); }}
      onMouseLeave={() => setIsHovered(false)}
      className="menu-item-container"
    >
      <motion.div
        transition={{ duration: 0.3 }}
        className={`gradient-menu-item ${isActive ? 'gradient-menu-item-active' : ''} ${isHovered ? 'gradient-menu-item-hover' : ''}`}
      >
        <span className="gradient-menu-item-content">
          {Icon && <Icon size={16} className="menu-item-icon" />}
          <span>{item}</span>
          {hasDropdown && (
            <ChevronDown 
              size={14} 
              className={`menu-chevron ${isActive ? 'menu-chevron-active' : ''}`}
            />
          )}
        </span>
      </motion.div>
      
      <AnimatePresence>
        {isActive && children && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 10 }}
            transition={transition}
            className={`menu-dropdown-container menu-dropdown-align-${dropdownAlign}`}
          >
            <motion.div
              transition={transition}
              layoutId="navbar-dropdown"
              className="menu-dropdown"
            >
              <motion.div layout className="menu-dropdown-content">
                {children}
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        /* CSS Custom Properties for gradient animation */
        @property --menu-pos-x {
          syntax: '<percentage>';
          initial-value: 50%;
          inherits: false;
        }
        @property --menu-pos-y {
          syntax: '<percentage>';
          initial-value: 100%;
          inherits: false;
        }
        @property --menu-spread-x {
          syntax: '<percentage>';
          initial-value: 150%;
          inherits: false;
        }
        @property --menu-spread-y {
          syntax: '<percentage>';
          initial-value: 180%;
          inherits: false;
        }
        @property --menu-color-1 {
          syntax: '<color>';
          initial-value: transparent;
          inherits: false;
        }
        @property --menu-color-2 {
          syntax: '<color>';
          initial-value: transparent;
          inherits: false;
        }
        @property --menu-color-3 {
          syntax: '<color>';
          initial-value: transparent;
          inherits: false;
        }
        @property --menu-border-angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }
        @property --menu-border-color-1 {
          syntax: '<color>';
          initial-value: transparent;
          inherits: false;
        }
        @property --menu-border-color-2 {
          syntax: '<color>';
          initial-value: transparent;
          inherits: false;
        }

        .menu-item-container {
          position: relative;
        }

        .gradient-menu-item {
          position: relative;
          display: flex;
          align-items: center;
          padding: 0.6rem 1rem;
          cursor: pointer;
          border-radius: 10px;
          overflow: hidden;
          
          /* Initial gradient state */
          --menu-pos-x: 50%;
          --menu-pos-y: 140%;
          --menu-spread-x: 150%;
          --menu-spread-y: 180%;
          --menu-color-1: rgba(0, 20, 40, 0.4);
          --menu-color-2: rgba(0, 50, 80, 0.2);
          --menu-color-3: transparent;
          --menu-border-angle: 45deg;
          --menu-border-color-1: rgba(0, 212, 255, 0.1);
          --menu-border-color-2: rgba(0, 255, 136, 0.05);
          
          background: radial-gradient(
            var(--menu-spread-x) var(--menu-spread-y) at var(--menu-pos-x) var(--menu-pos-y),
            var(--menu-color-1) 0%,
            var(--menu-color-2) 50%,
            var(--menu-color-3) 100%
          );
          
          transition: 
            --menu-pos-x 0.5s ease,
            --menu-pos-y 0.5s ease,
            --menu-spread-x 0.5s ease,
            --menu-spread-y 0.5s ease,
            --menu-color-1 0.5s ease,
            --menu-color-2 0.5s ease,
            --menu-color-3 0.5s ease,
            --menu-border-angle 0.5s ease,
            --menu-border-color-1 0.5s ease,
            --menu-border-color-2 0.5s ease,
            transform 0.3s ease,
            box-shadow 0.3s ease;
        }

        /* Animated gradient border */
        .gradient-menu-item::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(
            var(--menu-border-angle),
            var(--menu-border-color-1),
            var(--menu-border-color-2)
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
          transition: 
            --menu-border-angle 0.5s ease,
            --menu-border-color-1 0.5s ease,
            --menu-border-color-2 0.5s ease;
        }

        /* Hover state - warm gradient */
        .gradient-menu-item-hover,
        .gradient-menu-item:hover {
          --menu-pos-x: 0%;
          --menu-pos-y: 90%;
          --menu-spread-x: 120%;
          --menu-spread-y: 110%;
          --menu-color-1: rgba(0, 255, 136, 0.25);
          --menu-color-2: rgba(0, 212, 255, 0.15);
          --menu-color-3: rgba(100, 50, 150, 0.1);
          --menu-border-angle: 180deg;
          --menu-border-color-1: rgba(0, 255, 136, 0.6);
          --menu-border-color-2: rgba(0, 212, 255, 0.3);
          
          transform: translateY(-1px);
          box-shadow: 
            0 4px 20px rgba(0, 255, 136, 0.2),
            0 0 30px rgba(0, 212, 255, 0.1);
        }

        /* Active state */
        .gradient-menu-item-active {
          --menu-color-1: rgba(0, 255, 136, 0.3);
          --menu-color-2: rgba(0, 212, 255, 0.2);
          --menu-border-color-1: rgba(0, 255, 136, 0.8);
          --menu-border-color-2: rgba(0, 212, 255, 0.4);
        }

        .gradient-menu-item-content {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: var(--text-secondary, #94a3b8);
          font-family: var(--font-display, system-ui);
          font-size: 0.75rem;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          white-space: nowrap;
          transition: color 0.3s ease;
        }

        .gradient-menu-item:hover .gradient-menu-item-content,
        .gradient-menu-item-active .gradient-menu-item-content {
          color: var(--accent-primary, #00ff88);
        }

        .menu-item-icon {
          opacity: 0.8;
          transition: opacity 0.3s ease;
        }

        .gradient-menu-item:hover .menu-item-icon {
          opacity: 1;
        }

        .menu-chevron {
          transition: transform 0.3s ease, opacity 0.3s ease;
          opacity: 0.6;
        }

        .menu-chevron-active {
          transform: rotate(180deg);
          opacity: 1;
        }

        .menu-dropdown-container {
          position: absolute;
          top: calc(100% + 0.75rem);
          z-index: 200;
          padding-top: 0.5rem;
        }

        /* Center aligned (default) */
        .menu-dropdown-align-center {
          left: 50%;
          transform: translateX(-50%);
        }

        /* Right aligned - for dropdowns near right edge */
        .menu-dropdown-align-right {
          right: 0;
          left: auto;
          transform: none;
        }

        /* Left aligned - for dropdowns near left edge */
        .menu-dropdown-align-left {
          left: 0;
          right: auto;
          transform: none;
        }

        .menu-dropdown {
          background: rgba(10, 15, 30, 0.98);
          backdrop-filter: blur(20px);
          border-radius: 16px;
          overflow: hidden;
          border: 1px solid rgba(0, 212, 255, 0.2);
          box-shadow: 
            0 20px 40px rgba(0, 0, 0, 0.4),
            0 0 40px rgba(0, 212, 255, 0.1),
            inset 0 1px 0 rgba(255, 255, 255, 0.05);
          max-width: calc(100vw - 40px);
        }

        .menu-dropdown-content {
          padding: 1rem;
          min-width: 200px;
          max-width: calc(100vw - 60px);
        }
      `}</style>
    </div>
  );
};

/**
 * Menu - The main navbar container
 */
export const Menu = ({
  setActive,
  children,
  className = '',
}) => {
  return (
    <nav
      onMouseLeave={() => setActive(null)}
      className={`menu-nav ${className}`}
    >
      {children}

      <style>{`
        .menu-nav {
          position: relative;
          display: flex;
          align-items: center;
          gap: 0.25rem;
          padding: 0.35rem 0.5rem;
          background: rgba(5, 10, 25, 0.8);
          border: 1px solid rgba(0, 212, 255, 0.15);
          border-radius: 12px;
          backdrop-filter: blur(10px);
        }
      `}</style>
    </nav>
  );
};

/**
 * MenuLink - A link item within a dropdown
 */
export const MenuLink = ({ 
  to, 
  children, 
  icon: Icon,
  description,
  isActive = false,
}) => {
  return (
    <Link to={to} className={`menu-link ${isActive ? 'menu-link-active' : ''}`}>
      <div className="menu-link-main">
        {Icon && <Icon size={16} className="menu-link-icon" />}
        <span className="menu-link-text">{children}</span>
      </div>
      {description && (
        <span className="menu-link-description">{description}</span>
      )}

      <style>{`
        .menu-link {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          padding: 0.75rem 1rem;
          border-radius: 10px;
          text-decoration: none;
          transition: all 0.2s ease;
          position: relative;
        }

        .menu-link:hover {
          background: rgba(0, 212, 255, 0.1);
        }

        .menu-link-active {
          background: linear-gradient(135deg, rgba(0, 255, 136, 0.15), rgba(0, 212, 255, 0.1));
        }

        .menu-link-active::before {
          content: '';
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          width: 3px;
          height: 60%;
          background: var(--accent-primary, #00ff88);
          border-radius: 0 3px 3px 0;
          box-shadow: 0 0 10px var(--accent-primary, #00ff88);
        }

        .menu-link-main {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .menu-link-icon {
          color: var(--accent-secondary, #00d4ff);
          opacity: 0.8;
        }

        .menu-link-active .menu-link-icon {
          color: var(--accent-primary, #00ff88);
          opacity: 1;
        }

        .menu-link-text {
          color: var(--text-primary, #e2e8f0);
          font-size: 0.85rem;
          font-weight: 500;
        }

        .menu-link:hover .menu-link-text {
          color: var(--accent-secondary, #00d4ff);
        }

        .menu-link-active .menu-link-text {
          color: var(--accent-primary, #00ff88);
        }

        .menu-link-description {
          color: var(--text-muted, #64748b);
          font-size: 0.7rem;
          padding-left: calc(16px + 0.75rem);
          max-width: 200px;
        }
      `}</style>
    </Link>
  );
};

/**
 * MenuSection - A section header within a dropdown
 */
export const MenuSection = ({ title, children }) => {
  return (
    <div className="menu-section">
      {title && <div className="menu-section-title">{title}</div>}
      <div className="menu-section-content">
        {children}
      </div>

      <style>{`
        .menu-section {
          margin-bottom: 0.5rem;
        }

        .menu-section:last-child {
          margin-bottom: 0;
        }

        .menu-section-title {
          color: var(--text-muted, #64748b);
          font-size: 0.6rem;
          font-weight: 700;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          padding: 0.5rem 1rem 0.25rem;
          border-bottom: 1px solid rgba(0, 212, 255, 0.1);
          margin-bottom: 0.25rem;
        }

        .menu-section-content {
          display: flex;
          flex-direction: column;
          gap: 0.125rem;
        }
      `}</style>
    </div>
  );
};

/**
 * MenuDivider - A visual divider between menu items
 */
export const MenuDivider = () => {
  return (
    <div className="menu-divider">
      <style>{`
        .menu-divider {
          height: 1px;
          background: linear-gradient(90deg, 
            transparent, 
            rgba(0, 212, 255, 0.2) 20%, 
            rgba(0, 212, 255, 0.2) 80%, 
            transparent
          );
          margin: 0.5rem 0;
        }
      `}</style>
    </div>
  );
};

/**
 * DirectLink - A navbar item that links directly without dropdown, with gradient effect
 */
export const DirectLink = ({ to, icon: Icon, label, isActive = false }) => {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <Link 
      to={to} 
      className={`gradient-direct-link ${isActive ? 'gradient-direct-link-active' : ''} ${isHovered ? 'gradient-direct-link-hover' : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <span className="gradient-direct-link-content">
        {Icon && <Icon size={16} className="direct-link-icon" />}
        <span>{label}</span>
      </span>

      <style>{`
        .gradient-direct-link {
          position: relative;
          display: flex;
          align-items: center;
          padding: 0.6rem 1rem;
          text-decoration: none;
          border-radius: 10px;
          overflow: hidden;
          
          /* Initial gradient state */
          --menu-pos-x: 50%;
          --menu-pos-y: 140%;
          --menu-spread-x: 150%;
          --menu-spread-y: 180%;
          --menu-color-1: rgba(0, 20, 40, 0.4);
          --menu-color-2: rgba(0, 50, 80, 0.2);
          --menu-color-3: transparent;
          --menu-border-angle: 45deg;
          --menu-border-color-1: rgba(0, 212, 255, 0.1);
          --menu-border-color-2: rgba(0, 255, 136, 0.05);
          
          background: radial-gradient(
            var(--menu-spread-x) var(--menu-spread-y) at var(--menu-pos-x) var(--menu-pos-y),
            var(--menu-color-1) 0%,
            var(--menu-color-2) 50%,
            var(--menu-color-3) 100%
          );
          
          transition: 
            --menu-pos-x 0.5s ease,
            --menu-pos-y 0.5s ease,
            --menu-spread-x 0.5s ease,
            --menu-spread-y 0.5s ease,
            --menu-color-1 0.5s ease,
            --menu-color-2 0.5s ease,
            --menu-color-3 0.5s ease,
            --menu-border-angle 0.5s ease,
            --menu-border-color-1 0.5s ease,
            --menu-border-color-2 0.5s ease,
            transform 0.3s ease,
            box-shadow 0.3s ease;
        }

        /* Animated gradient border */
        .gradient-direct-link::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(
            var(--menu-border-angle),
            var(--menu-border-color-1),
            var(--menu-border-color-2)
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }

        /* Hover state */
        .gradient-direct-link-hover,
        .gradient-direct-link:hover {
          --menu-pos-x: 0%;
          --menu-pos-y: 90%;
          --menu-spread-x: 120%;
          --menu-spread-y: 110%;
          --menu-color-1: rgba(0, 255, 136, 0.25);
          --menu-color-2: rgba(0, 212, 255, 0.15);
          --menu-color-3: rgba(100, 50, 150, 0.1);
          --menu-border-angle: 180deg;
          --menu-border-color-1: rgba(0, 255, 136, 0.6);
          --menu-border-color-2: rgba(0, 212, 255, 0.3);
          
          transform: translateY(-1px);
          box-shadow: 
            0 4px 20px rgba(0, 255, 136, 0.2),
            0 0 30px rgba(0, 212, 255, 0.1);
        }

        /* Active state */
        .gradient-direct-link-active {
          --menu-color-1: rgba(0, 255, 136, 0.3);
          --menu-color-2: rgba(0, 212, 255, 0.2);
          --menu-border-color-1: rgba(0, 255, 136, 0.8);
          --menu-border-color-2: rgba(0, 212, 255, 0.4);
        }

        .gradient-direct-link-content {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: var(--text-secondary, #94a3b8);
          font-family: var(--font-display, system-ui);
          font-size: 0.75rem;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          white-space: nowrap;
          transition: color 0.3s ease;
        }

        .gradient-direct-link:hover .gradient-direct-link-content,
        .gradient-direct-link-active .gradient-direct-link-content {
          color: var(--accent-primary, #00ff88);
        }

        .direct-link-icon {
          opacity: 0.8;
          transition: opacity 0.3s ease;
        }

        .gradient-direct-link:hover .direct-link-icon,
        .gradient-direct-link-active .direct-link-icon {
          opacity: 1;
        }
      `}</style>
    </Link>
  );
};

export default Menu;
