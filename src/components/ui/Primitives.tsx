import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Info,
  X,
  ZoomIn,
} from 'lucide-react';
import type { ToastMessage } from '../../context/CampusContext';
import type { NotificationItem } from '../../types/academic';

export function BrandMark({ compact = false, inverted = false }: { compact?: boolean; inverted?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-xs ${
          inverted ? 'bg-white text-[#1D4ED8]' : 'bg-[#1D4ED8] text-white'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="w-4.5 h-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3L3 8l9 5 9-5-9-5z" />
          <path d="M6 10.5v5.2c0 .6.4 1.2 1 1.5 3.1 1.7 6.9 1.7 10 0 .6-.3 1-.9 1-1.5v-5.2" />
        </svg>
      </div>
      {!compact && (
        <span
          className={`font-display text-[17px] font-bold tracking-tight whitespace-nowrap truncate ${
            inverted ? 'text-white' : 'text-[#0F274A]'
          }`}
        >
          SMIT Edu
        </span>
      )}
    </div>
  );
}

export function Avatar({
  src,
  name,
  size = 'md',
  onClick,
}: {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
}) {
  const [errored, setErrored] = useState(false);
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'SE';

  const sizeClass = {
    xs: 'w-7 h-7 text-[11px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-9 h-9 text-xs',
    lg: 'w-11 h-11 text-sm',
    xl: 'w-16 h-16 text-lg',
  }[size];

  if (!src || errored) {
    const inner = (
      <div
        className={`${sizeClass} rounded-lg bg-[#DBEAFE] text-[#1D4ED8] font-semibold flex items-center justify-center shrink-0 select-none border border-[#BFDBFE]`}
        aria-hidden={!onClick}
      >
        {initials}
      </div>
    );
    if (!onClick) return inner;
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`View photo of ${name}`}
        className="shrink-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] cursor-pointer"
      >
        {inner}
      </button>
    );
  }

  if (!onClick) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setErrored(true)}
        className={`${sizeClass} rounded-lg object-cover bg-[#EFF6FF] border border-[#DCE7F7] shrink-0`}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Enlarge photo of ${name}`}
      className="group relative shrink-0 rounded-lg overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#2563EB] cursor-pointer"
    >
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setErrored(true)}
        className={`${sizeClass} rounded-lg object-cover bg-[#EFF6FF] border border-[#DCE7F7] transition-transform duration-200 group-hover:scale-105`}
      />
      <span className="pointer-events-none absolute inset-0 bg-[#0F274A]/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <ZoomIn className="w-3.5 h-3.5 text-white" />
      </span>
    </button>
  );
}

export function ImageLightbox({
  open,
  src,
  title,
  subtitle,
  onClose,
}: {
  open: boolean;
  src?: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const initials =
    title
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'SE';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-8 bg-[#08142B]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md bg-white border border-[#DCE7F7] rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#E5EEFA] bg-[#F8FBFF]">
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold text-[#0F274A] truncate">{title}</h3>
            {subtitle && (
              <p className="text-[11px] font-mono text-[#526F99] truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image preview"
            className="p-1.5 rounded-lg text-[#476285] hover:text-[#0F274A] hover:bg-[#EFF6FF] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 flex items-center justify-center bg-[#F4F7FC]">
          {src ? (
            <img
              src={src}
              alt={title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[65vh] object-contain rounded-xl border border-[#DCE7F7] bg-white"
            />
          ) : (
            <div className="w-56 h-56 rounded-2xl bg-[#DBEAFE] text-[#1D4ED8] font-display text-5xl font-bold flex items-center justify-center">
              {initials}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type StatusTone =
  | 'submitted'
  | 'approved'
  | 'reviewed'
  | 'published'
  | 'active'
  | 'live'
  | 'pending'
  | 'pending_review'
  | 'waiting'
  | 'scheduled'
  | 'late'
  | 'revision_requested'
  | 'overdue'
  | 'draft'
  | 'archived'
  | 'closed'
  | 'completed'
  | 'inactive'
  | 'graduated';

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  submitted: { label: 'Submitted', className: 'bg-[#DBEAFE] text-[#1D4ED8]' },
  approved: { label: 'Approved', className: 'bg-[#DCFCE7] text-[#15803D]' },
  reviewed: { label: 'Reviewed', className: 'bg-[#E0F2FE] text-[#0369A1]' },
  published: { label: 'Published', className: 'bg-[#DBEAFE] text-[#1D4ED8]' },
  active: { label: 'Active', className: 'bg-[#DBEAFE] text-[#1D4ED8]' },
  live: { label: 'Live Now', className: 'bg-[#DCFCE7] text-[#15803D]' },
  pending: { label: 'Pending', className: 'bg-[#FEF3C7] text-[#B45309]' },
  pending_review: { label: 'Pending Review', className: 'bg-[#FEF3C7] text-[#B45309]' },
  waiting: { label: 'Waiting', className: 'bg-[#FEF3C7] text-[#B45309]' },
  scheduled: { label: 'Scheduled', className: 'bg-[#E0E7FF] text-[#4338CA]' },
  late: { label: 'Late', className: 'bg-[#FFEDD5] text-[#C2410C]' },
  revision_requested: { label: 'Revision Needed', className: 'bg-[#FFEDD5] text-[#C2410C]' },
  overdue: { label: 'Overdue', className: 'bg-[#FEE2E2] text-[#B91C1C]' },
  draft: { label: 'Draft', className: 'bg-[#EFF5FF] text-[#476285]' },
  archived: { label: 'Archived', className: 'bg-[#EFF5FF] text-[#476285]' },
  closed: { label: 'Closed', className: 'bg-[#EFF5FF] text-[#476285]' },
  completed: { label: 'Completed', className: 'bg-[#DBEAFE] text-[#1D4ED8]' },
  inactive: { label: 'Inactive', className: 'bg-[#EFF5FF] text-[#476285]' },
  graduated: { label: 'Graduated', className: 'bg-[#DCFCE7] text-[#15803D]' },
};

export function StatusBadge({ status, labelOverride }: { status: StatusTone | string; labelOverride?: string }) {
  const meta = STATUS_MAP[status] || {
    label: status,
    className: 'bg-[#EFF5FF] text-[#476285]',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 ${meta.className}`}>
      {labelOverride || meta.label}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#08142B]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white border border-[#DCE7F7] rounded-xl shadow-xl overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E5EEFA] bg-[#F8FBFF]">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#0F274A] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-[#476285]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#476285] hover:text-[#0F274A] hover:bg-[#EFF6FF] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function SlideDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#08142B]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl h-full flex flex-col bg-white border-l border-[#DCE7F7] shadow-2xl">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E5EEFA] bg-[#F8FBFF]">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#0F274A] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-[#476285] truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-1.5 rounded-lg text-[#476285] hover:text-[#0F274A] hover:bg-[#EFF6FF] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 border border-dashed border-[#C7D7EE] rounded-xl bg-white">
      <div className="w-11 h-11 rounded-lg bg-[#EFF6FF] flex items-center justify-center text-[#1D4ED8] mb-3.5">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="font-display text-base font-semibold text-[#0F274A]">{title}</h3>
      <p className="mt-1 text-sm text-[#476285] max-w-md">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-20 lg:bottom-4 right-4 z-[80] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#0F274A] text-white border border-white/15 shadow-lg text-sm"
          role="status"
        >
          {t.variant === 'success' && <CheckCircle2 className="w-4 h-4 text-[#60A5FA] mt-0.5 shrink-0" />}
          {t.variant === 'error' && <AlertCircle className="w-4 h-4 text-[#FCA5A5] mt-0.5 shrink-0" />}
          {t.variant === 'info' && <Info className="w-4 h-4 text-[#93C5FD] mt-0.5 shrink-0" />}
          <span className="flex-1 leading-snug">{t.title}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss message"
            className="text-white/60 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function PushNotificationStack({
  alerts,
  onOpen,
  onDismiss,
}: {
  alerts: NotificationItem[];
  onOpen: (n: NotificationItem) => void;
  onDismiss: (id: string) => void;
}) {
  if (alerts.length === 0) return null;
  return (
    <div
      className="fixed top-16 sm:top-20 right-4 z-[75] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)]"
      aria-live="polite"
    >
      {alerts.map((n) => (
        <div
          key={n.id}
          className="bg-white border border-[#BFDBFE] rounded-xl shadow-[0_14px_34px_rgba(15,39,74,0.14)] overflow-hidden"
        >
          <div className="flex items-start gap-3 p-3.5">
            <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[#1D4ED8] flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <button
              type="button"
              onClick={() => onOpen(n)}
              className="flex-1 min-w-0 text-left group cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-mono uppercase tracking-wider text-[#1D4ED8] font-semibold">
                  New Alert
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1D4ED8] group-hover:underline">
                  Open <ArrowRight className="w-3 h-3" />
                </span>
              </div>
              <div className="mt-0.5 text-xs font-bold text-[#0F274A] truncate">
                {n.title}
              </div>
              <p className="mt-0.5 text-[11.5px] text-[#476285] line-clamp-2 leading-snug">
                {n.message}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onDismiss(n.id)}
              aria-label="Dismiss notification alert"
              className="p-1 rounded-md text-[#6B82A3] hover:text-[#0F274A] hover:bg-[#EFF6FF] shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export const inputClass =
  'w-full px-3 py-2 text-sm bg-white text-[#0F274A] border border-[#C7D7EE] rounded-lg placeholder:text-[#7D95B5] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition-colors';

export const labelClass = 'block text-xs font-semibold text-[#1E3A6B] mb-1.5';

export const btnPrimaryClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F274A] hover:bg-[#183B70] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

export const btnEmeraldClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-xs';

export const btnSecondaryClass =
  'inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-semibold text-[#0F274A] bg-white hover:bg-[#EFF6FF] border border-[#C7D7EE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer';
