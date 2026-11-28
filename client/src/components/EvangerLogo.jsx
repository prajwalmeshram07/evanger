import React, { useId } from 'react';

/**
 * Single consistent Evanger brand logo used across the entire application.
 */
const EvangerLogo = ({
  subtitle = 'EVENT MANAGEMENT',
  theme = 'dark',
  size = 'md',
  showSubtitle = true,
  className = '',
}) => {
  const gradId = useId();
  const isLight = theme === 'light';

  const dimensions =
    size === 'lg'
      ? { icon: 'w-11 h-11', title: 'text-2xl', sub: 'text-[10px]' }
      : size === 'sm'
      ? { icon: 'w-8 h-8', title: 'text-lg', sub: 'text-[8.5px]' }
      : { icon: 'w-10 h-10', title: 'text-[22px]', sub: 'text-[9.5px]' };

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${dimensions.icon} shrink-0 drop-shadow-[0_4px_12px_rgba(128,224,78,0.28)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#c7f677" />
            <stop offset="55%" stopColor="#7ed946" />
            <stop offset="100%" stopColor="#3c9f23" />
          </linearGradient>
        </defs>
        {/* Top bar */}
        <path
          d="M15 7.5H39.5C41.433 7.5 43 9.067 43 11V13.2C43 15.133 41.433 16.7 39.5 16.7H17.5C15.567 16.7 14 18.267 14 20.2V20.5H8V15.5C8 11.082 11.134 7.5 15 7.5Z"
          fill={`url(#${gradId})`}
        />
        {/* Middle diagonal notch bar */}
        <path
          d="M8 23.2L35.5 20.5C37.433 20.31 39 21.82 39 23.76V26C39 27.933 37.433 29.5 35.5 29.5H16.5C14.567 29.5 13 31.067 13 33V33.5H8V23.2Z"
          fill={`url(#${gradId})`}
        />
        {/* Bottom bar */}
        <path
          d="M8 31.5H15.5V33.8C15.5 35.733 17.067 37.3 19 37.3H39.5C41.433 37.3 43 38.867 43 40.8V42.5C43 44.433 41.433 46 39.5 46H16C11.582 46 8 42.418 8 38V31.5Z"
          fill={`url(#${gradId})`}
        />
      </svg>

      <div className="leading-none">
        <div
          className={`${dimensions.title} font-extrabold tracking-tight flex items-baseline ${
            isLight ? 'text-[#0b2113]' : 'text-white'
          }`}
        >
          <span>Evan</span>
          <span className={isLight ? 'text-[#439c25]' : 'text-[#9ce85d]'}>ger</span>
        </div>
        {showSubtitle && (
          <p
            className={`${dimensions.sub} font-semibold tracking-[0.16em] uppercase mt-1 ${
              isLight ? 'text-[#4b6352]' : 'text-[#9fb8a5]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
};

export default EvangerLogo;
