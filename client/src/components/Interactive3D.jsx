import React, { useEffect, useRef, useState } from 'react';

/**
 * GPU-accelerated 3D pointer-tracking tilt card with holographic specular glare.
 */
export const Tilt3DCard = ({
  children,
  className = '',
  maxTilt = 7,
  scale = 1.015,
  glare = true,
  glareColor = 'rgba(168, 232, 107, 0.22)',
  onClick,
  as: Component = 'div',
  ...rest
}) => {
  const cardRef = useRef(null);
  const rafRef = useRef(null);
  const [style, setStyle] = useState({
    transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
  });
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 });

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    const rotateY = (px - 0.5) * (maxTilt * 2);
    const rotateX = (0.5 - py) * (maxTilt * 2);

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      setStyle({
        transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(${scale}, ${scale}, ${scale})`,
        transition: 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1)',
      });
      if (glare) {
        setGlarePos({ x: px * 100, y: py * 100, opacity: 1 });
      }
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      transition: 'transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
    });
    if (glare) {
      setGlarePos((prev) => ({ ...prev, opacity: 0 }));
    }
  };

  return (
    <Component
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={style}
      className={`relative will-change-transform ${className}`}
      {...rest}
    >
      {children}
      {glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-20"
          style={{
            opacity: glarePos.opacity,
            background: `radial-gradient(circle 220px at ${glarePos.x}% ${glarePos.y}%, ${glareColor}, transparent 70%)`,
          }}
        />
      )}
    </Component>
  );
};

/**
 * Genuine CSS preserve-3d interactive glass prism + orbital rings.
 * Responds to hover parallax and boosts spin when clicked.
 */
export const Floating3DCrystal = ({
  size = 'md',
  className = '',
  interactive = true,
  label = 'E',
}) => {
  const [boosted, setBoosted] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const containerRef = useRef(null);

  const dims =
    size === 'sm'
      ? { box: 68, cube: 34, ring1: 62, ring2: 52, font: 'text-sm' }
      : size === 'lg'
      ? { box: 140, cube: 68, ring1: 126, ring2: 106, font: 'text-2xl' }
      : { box: 96, cube: 46, ring1: 86, ring2: 72, font: 'text-lg' };

  const half = dims.cube / 2;

  const handleMove = (e) => {
    if (!interactive || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 24, ry: x * 24 });
  };

  const handleClick = () => {
    if (!interactive) return;
    setBoosted(true);
    setTimeout(() => setBoosted(false), 1800);
  };

  const faceBase =
    'absolute inset-0 rounded-xl border border-[#a8e86b]/55 flex items-center justify-center font-black select-none backdrop-blur-md';

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      onClick={handleClick}
      title={interactive ? 'Click to boost 3D spin' : undefined}
      style={{ width: dims.box, height: dims.box }}
      className={`ev-perspective relative flex items-center justify-center select-none ${
        interactive ? 'cursor-pointer' : 'pointer-events-none'
      } ${className}`}
    >
      {/* Ambient radial glow */}
      <div
        className={`absolute inset-2 rounded-full blur-xl transition-all duration-500 ${
          boosted ? 'bg-[#a8e86b]/55 scale-125' : 'bg-[#7ed946]/25'
        }`}
      />

      <div
        className="ev-preserve-3d relative flex items-center justify-center transition-transform duration-300 ease-out animate-ev-float"
        style={{
          width: dims.box,
          height: dims.box,
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Outer 3D Orbital Ring */}
        <div
          className="ev-orbit-ring absolute rounded-full border border-[#a8e86b]/45 shadow-[0_0_16px_rgba(168,232,107,0.25)]"
          style={{ width: dims.ring1, height: dims.ring1 }}
        >
          <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#a8e86b] shadow-[0_0_10px_#a8e86b]" />
        </div>

        {/* Inner Counter-Rotating 3D Ring */}
        <div
          className="ev-orbit-ring-alt absolute rounded-full border border-dashed border-[#d5f3a6]/35"
          style={{ width: dims.ring2, height: dims.ring2 }}
        />

        {/* 6-Face 3D Glass Cube */}
        <div
          className={`relative ${boosted ? 'ev-cube-spin-fast' : 'ev-cube-spin'}`}
          style={{ width: dims.cube, height: dims.cube }}
        >
          <div
            className={`${faceBase} ${dims.font} text-[#c7f677] bg-gradient-to-br from-[#1b4a2b]/85 to-[#0b2113]/85 shadow-[inset_0_0_16px_rgba(168,232,107,0.28)]`}
            style={{ transform: `translateZ(${half}px)` }}
          >
            {label}
          </div>
          <div
            className={`${faceBase} ${dims.font} text-[#a8e86b] bg-gradient-to-br from-[#12361f]/80 to-[#081a0f]/80`}
            style={{ transform: `rotateY(180deg) translateZ(${half}px)` }}
          >
            ✦
          </div>
          <div
            className={`${faceBase} bg-[#184427]/70`}
            style={{ transform: `rotateY(90deg) translateZ(${half}px)` }}
          />
          <div
            className={`${faceBase} bg-[#10301b]/70`}
            style={{ transform: `rotateY(-90deg) translateZ(${half}px)` }}
          />
          <div
            className={`${faceBase} bg-[#215732]/70`}
            style={{ transform: `rotateX(90deg) translateZ(${half}px)` }}
          />
          <div
            className={`${faceBase} bg-[#0b2113]/80`}
            style={{ transform: `rotateX(-90deg) translateZ(${half}px)` }}
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Interactive 3D double-sided certificate medallion that tilts & flips on click.
 */
export const Interactive3DMedallion = ({ count = 0 }) => {
  const [flipped, setFlipped] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setFlipped((v) => !v)}
      title="Click to flip 3D Evanger Seal"
      className="ev-perspective group relative w-16 h-16 shrink-0 focus:outline-none cursor-pointer"
    >
      <div
        className="ev-preserve-3d w-full h-full relative transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
        style={{
          transform: flipped
            ? 'rotateY(180deg) rotateX(8deg)'
            : 'rotateY(0deg) rotateX(6deg)',
        }}
      >
        {/* Front Face */}
        <div className="ev-backface-hidden absolute inset-0 rounded-full bg-gradient-to-br from-[#f3d478] via-[#d9a93b] to-[#8c6514] p-[3px] shadow-[0_8px_20px_rgba(11,33,19,0.22)]">
          <div className="w-full h-full rounded-full bg-gradient-to-br from-[#0e2e1a] to-[#081a0e] flex flex-col items-center justify-center border border-[#f5da88]/50">
            <span className="text-base font-black text-[#f5da88] leading-none">E</span>
            <span className="text-[7px] font-bold tracking-widest text-[#a8e86b] mt-0.5 uppercase">
              Verified
            </span>
          </div>
        </div>

        {/* Back Face */}
        <div
          className="ev-backface-hidden absolute inset-0 rounded-full bg-gradient-to-br from-[#a8e86b] via-[#5bb836] to-[#1f5616] p-[3px] shadow-[0_8px_20px_rgba(62,140,34,0.3)]"
          style={{ transform: 'rotateY(180deg)' }}
        >
          <div className="w-full h-full rounded-full bg-[#0b2113] flex flex-col items-center justify-center border border-[#a8e86b]/60">
            <span className="text-sm font-extrabold text-[#a8e86b] leading-none">{count}</span>
            <span className="text-[7px] font-bold tracking-wider text-white/90 mt-0.5 uppercase">
              Earned
            </span>
          </div>
        </div>
      </div>
    </button>
  );
};

/**
 * Smooth animated counter with easeOutQuart.
 */
export const AnimatedCounter = ({ value = 0, duration = 750, prefix = '', suffix = '', format = true }) => {
  const numericTarget = Number(value) || 0;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(numericTarget);
      return;
    }

    let start = null;
    let rafId = null;
    const from = 0;

    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min(1, (ts - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplay(Math.round(from + (numericTarget - from) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [numericTarget, duration]);

  return (
    <span>
      {prefix}
      {format ? display.toLocaleString() : display}
      {suffix}
    </span>
  );
};
