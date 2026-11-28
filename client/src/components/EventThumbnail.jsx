import React, { useState } from 'react';

export const getEventImageUrl = (bannerImage) => {
  if (!bannerImage || bannerImage === 'no-photo.jpg') return null;
  if (bannerImage.startsWith('/uploads')) return `http://localhost:5000${bannerImage}`;
  if (bannerImage.startsWith('http://') || bannerImage.startsWith('https://')) return bannerImage;
  return `http://localhost:5000/uploads/${bannerImage}`;
};

const CATEGORY_THEMES = {
  Hackathon: {
    bg: 'from-[#161b40] via-[#2b1f5c] to-[#1a3e4c]',
    accent: 'bg-[#b8ea7d] text-[#0c2415]',
    tagBg: 'bg-[#e6f5d5] text-[#2a5c14]',
  },
  Workshop: {
    bg: 'from-[#0c273b] via-[#133b5c] to-[#112438]',
    accent: 'bg-[#dfd8ff] text-[#35267a]',
    tagBg: 'bg-[#ece9fe] text-[#4c38a8]',
  },
  Contest: {
    bg: 'from-[#3b2109] via-[#6b3c0e] to-[#261606]',
    accent: 'bg-[#fce2a6] text-[#5c3605]',
    tagBg: 'bg-[#fdf1d6] text-[#7a4b0b]',
  },
  Conference: {
    bg: 'from-[#0d2e26] via-[#174d3e] to-[#0a1f1b]',
    accent: 'bg-[#c5f0e2] text-[#0f4232]',
    tagBg: 'bg-[#dff5ee] text-[#175e48]',
  },
  Seminar: {
    bg: 'from-[#1f2937] via-[#374151] to-[#111827]',
    accent: 'bg-[#e5e7eb] text-[#1f2937]',
    tagBg: 'bg-[#f1f3f5] text-[#374151]',
  },
  Cultural: {
    bg: 'from-[#3f142b] via-[#6e1f45] to-[#1e0b16]',
    accent: 'bg-[#fbd5e8] text-[#6e1640]',
    tagBg: 'bg-[#fce7f2] text-[#831c4c]',
  },
};

export const getCategoryTheme = (category) => {
  return CATEGORY_THEMES[category] || CATEGORY_THEMES.Conference;
};

const EventThumbnail = ({ event, className = 'w-14 h-10 rounded-lg', textSize = 'text-xs' }) => {
  const [imgError, setImgError] = useState(false);
  const url = getEventImageUrl(event?.bannerImage);
  const theme = getCategoryTheme(event?.category);

  if (url && !imgError) {
    return (
      <img
        src={url}
        alt={event?.title || 'Event'}
        onError={() => setImgError(true)}
        className={`${className} object-cover shrink-0 bg-[#12311d]`}
      />
    );
  }

  return (
    <div
      className={`${className} shrink-0 bg-gradient-to-br ${theme.bg} flex items-center justify-center relative overflow-hidden`}
    >
      <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_70%_25%,rgba(168,232,107,0.7),transparent_60%)]" />
      <span className={`relative z-10 font-extrabold uppercase tracking-wider text-white/90 ${textSize} px-2 text-center line-clamp-1`}>
        {event?.title?.slice(0, 2) || 'EV'}
      </span>
    </div>
  );
};

export default EventThumbnail;
