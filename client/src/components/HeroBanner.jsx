import React, { useState, useRef } from 'react';
import { Floating3DCrystal } from './Interactive3D';

const HeroBanner = ({
  icon,
  titlePrefix,
  titleHighlight,
  subtitle,
  rightContent = null,
}) => {
  const bannerRef = useRef(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    if (!bannerRef.current) return;
    const rect = bannerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    setParallax({ x, y });
  };

  return (
    <div
      ref={bannerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      className="relative rounded-2xl overflow-hidden bg-[#0c2415] text-white shadow-[0_14px_36px_rgba(11,33,19,0.18)] mb-6 animate-ev-rise"
    >
      {/* Stage Photography Background with subtle mouse parallax */}
      <img
        src="/images/hero-stage.jpg"
        alt=""
        style={{
          transform: `translate3d(${(-parallax.x * 0.6).toFixed(1)}px, ${(-parallax.y * 0.6).toFixed(1)}px, 0) scale(1.06)`,
        }}
        className="absolute inset-0 w-full h-full object-cover object-center opacity-55 transition-transform duration-300 ease-out will-change-transform"
      />
      {/* Deep Forest Green Overlay Gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, rgba(10, 32, 18, 0.96) 0%, rgba(14, 46, 24, 0.88) 48%, rgba(14, 42, 23, 0.52) 100%)',
        }}
      />
      {/* Interactive Ambient Glow Orb */}
      <div
        aria-hidden="true"
        style={{
          transform: `translate3d(${(parallax.x * 1.4).toFixed(1)}px, ${(parallax.y * 1.4).toFixed(1)}px, 0)`,
        }}
        className="pointer-events-none absolute -right-10 -top-12 w-60 h-60 rounded-full bg-[#a8e86b]/15 blur-3xl transition-transform duration-300 ease-out"
      />

      {/* Lime Decorative Swoosh */}
      <svg
        className="absolute right-0 bottom-0 h-full w-64 pointer-events-none opacity-80"
        viewBox="0 0 260 160"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M260 40C205 60 190 120 120 160H260V40Z"
          fill="url(#bannerWave)"
        />
        <defs>
          <linearGradient id="bannerWave" x1="120" y1="160" x2="260" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#65c436" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#a8e86b" stopOpacity="0.45" />
          </linearGradient>
        </defs>
      </svg>

      <div className="relative z-10 px-7 py-7 md:px-9 md:py-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          {icon && (
            <div className="w-13 h-13 rounded-2xl bg-[#224729]/85 border border-[#72c949]/35 flex items-center justify-center text-[#b7f079] shrink-0 shadow-[0_8px_20px_rgba(0,0,0,0.25)] transition-transform duration-300 hover:scale-110 hover:rotate-3">
              {icon}
            </div>
          )}
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex flex-wrap items-center gap-x-2">
              <span className="text-white">{titlePrefix}</span>
              <span className="text-[#a8e86b] relative inline-flex items-center">
                {titleHighlight}
                <svg
                  className="w-5 h-5 ml-1.5 -mt-3 text-[#a8e86b] animate-pulse"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <path d="M5 12L2 9M12 6V2M17 10l3-3" />
                </svg>
              </span>
            </h1>
            {subtitle && (
              <p className="text-sm text-[#c7d8cb] mt-1.5 max-w-xl leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {rightContent}
          <div className="hidden md:flex items-center">
            <Floating3DCrystal size="sm" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroBanner;
