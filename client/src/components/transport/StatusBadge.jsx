import React from 'react';

const TRACKING_STATUS_MAP = {
  active: {
    label: 'Live Active',
    dot: 'bg-[#B6F500] animate-pulse',
    classes:
      'bg-[#e6f5d5] text-[#286313] border-[#cde7b0] dark:bg-[#B6F500]/15 dark:text-[#B6F500] dark:border-[#B6F500]/35',
  },
  not_started: {
    label: 'Not Started',
    dot: 'bg-slate-400',
    classes:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#1a2920] dark:text-[#A4B0A7] dark:border-[#26352B]',
  },
  paused: {
    label: 'Paused',
    dot: 'bg-amber-500',
    classes:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  arrived: {
    label: 'Arrived',
    dot: 'bg-emerald-500',
    classes:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/35',
  },
  offline: {
    label: 'Signal Offline',
    dot: 'bg-orange-500',
    classes:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/35',
  },
  stopped: {
    label: 'Stopped',
    dot: 'bg-red-500',
    classes:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
  },
};

const PERMISSION_STATUS_MAP = {
  granted: {
    label: 'Granted',
    dot: 'bg-[#83B918] dark:bg-[#B6F500]',
    classes:
      'bg-[#e6f5d5] text-[#286313] border-[#cde7b0] dark:bg-[#B6F500]/15 dark:text-[#B6F500] dark:border-[#B6F500]/35',
  },
  pending: {
    label: 'Not Granted',
    dot: 'bg-amber-500',
    classes:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  revoked: {
    label: 'Revoked',
    dot: 'bg-red-500',
    classes:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
  },
};

export function TrackingStatusBadge({ status = 'not_started' }) {
  const cfg = TRACKING_STATUS_MAP[status] || TRACKING_STATUS_MAP.not_started;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${cfg.classes}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function PermissionStatusBadge({ status = 'pending' }) {
  const cfg = PERMISSION_STATUS_MAP[status] || PERMISSION_STATUS_MAP.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${cfg.classes}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function formatTimeAgo(dateInput) {
  if (!dateInput) return 'Never';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000));
  if (diffSec < 5) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ${diffMin % 60}m ago`;
}
