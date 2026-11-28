import React from 'react';
import { useTheme } from '../context/ThemeContext';

/**
 * Interactive Dark / Light mode pill toggle matching the Evanger emerald-lime aesthetic.
 */
const ThemeToggle = ({ className = '', compact = false }) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`group relative inline-flex items-center rounded-full border transition-all duration-300 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#a8e86b] ${
        compact ? 'h-9 w-[66px] p-1' : 'h-10 w-[76px] p-1'
      } ${
        isDark
          ? 'bg-[#0e2115] border-[#264b33] shadow-[0_0_18px_rgba(168,232,107,0.18)] hover:border-[#a8e86b]/60'
          : 'bg-white border-[#e6e4db] shadow-[0_2px_8px_rgba(11,33,19,0.06)] hover:border-[#a8e86b]'
      } ${className}`}
    >
      {/* Background icons */}
      <span
        aria-hidden="true"
        className={`flex-1 flex items-center justify-center transition-opacity duration-200 ${
          isDark ? 'opacity-55 text-[#88a893]' : 'opacity-0'
        }`}
      >
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      </span>
      <span
        aria-hidden="true"
        className={`flex-1 flex items-center justify-center transition-opacity duration-200 ${
          isDark ? 'opacity-0' : 'opacity-55 text-[#5a6c5e]'
        }`}
      >
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      </span>

      {/* Sliding 3D Thumb */}
      <span
        className={`absolute top-1 left-1 flex items-center justify-center rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          compact ? 'w-7 h-7' : 'w-8 h-8'
        } ${
          isDark
            ? `${compact ? 'translate-x-[28px]' : 'translate-x-[36px]'} bg-gradient-to-br from-[#c7f677] to-[#8ae04a] text-[#07140c] shadow-[0_2px_12px_rgba(168,232,107,0.45)]`
            : 'translate-x-0 bg-gradient-to-br from-[#173c24] to-[#0b2113] text-[#f5da88] shadow-[0_2px_8px_rgba(11,33,19,0.28)]'
        }`}
      >
        {isDark ? (
          <svg
            className="w-4 h-4 transition-transform duration-300 group-hover:rotate-12"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        ) : (
          <svg
            className="w-4 h-4 transition-transform duration-500 group-hover:rotate-90"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="4" fill="currentColor" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        )}
      </span>
    </button>
  );
};

export default ThemeToggle;
