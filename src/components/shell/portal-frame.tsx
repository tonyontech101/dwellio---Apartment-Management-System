'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Lock,
  LogOut,
  Menu,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import type { ThemeMode } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';

export type PortalBadgeTone = 'red' | 'orange' | 'blue' | 'neutral';

export interface PortalNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: number;
  badgeTone?: PortalBadgeTone;
  badgeTitle?: string;
  disabled?: boolean;
}

export interface PortalNavGroup {
  label: string;
  items: PortalNavItem[];
}

export interface PortalFrameProps {
  authorityLabel: string;
  brandHref: string;
  navGroups: PortalNavGroup[];
  sidebarExtra?: React.ReactNode;
  pageTitle: string;
  pageSubtitle: string;
  toolbarRight?: React.ReactNode;
  children: React.ReactNode;
}

export function DwellioMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="7"
        fill="var(--tint-blue)"
      />
      <path
        d="M8.25 19.75V12.4L14 8.25L19.75 12.4V19.75H16.25V15.2C16.25 14.0954 15.3546 13.2 14.25 13.2H13.75C12.6454 13.2 11.75 14.0954 11.75 15.2V19.75H8.25Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

const BADGE_CLASS_MAP: Record<PortalBadgeTone, string> = {
  red: 'bg-[var(--status-red-bg)] text-[var(--status-red-text)]',
  orange: 'bg-[var(--status-orange-bg)] text-[var(--status-orange-text)]',
  blue: 'bg-[var(--tint-blue-soft)] text-[var(--tint-blue-text)]',
  neutral: 'bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)]',
};

const THEME_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Auto', icon: Monitor },
];

export function PortalFrame({
  authorityLabel,
  brandHref,
  navGroups,
  sidebarExtra,
  pageTitle,
  pageSubtitle,
  toolbarRight,
  children,
}: PortalFrameProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, signOut, theme, setTheme, resetDemoData } = useDwellio();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleSignOut = () => {
    signOut();
    router.replace('/login');
  };

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  const sidebarBody = (
    <div className="flex h-full flex-col">
      {/* Brand & Authority Header */}
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3 shrink-0">
        <Link href={brandHref} className="flex items-center gap-2.5 min-w-0">
          <DwellioMark />
          <div className="min-w-0">
            <div className="text-[15px] font-semibold leading-tight tracking-[-0.015em] text-[var(--text-primary)]">
              Dwellio
            </div>
            <div className="text-[13px] leading-tight text-[var(--text-secondary)] truncate">
              {authorityLabel}
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Scrollable Navigation & Optional Context Switcher */}
      <div className="flex-1 overflow-y-auto pb-3">
        <nav aria-label={`${authorityLabel} navigation`} className="px-2.5 pt-1 space-y-4">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="px-2.5 pb-1 text-[13px] font-medium text-[var(--text-secondary)]">
                {group.label}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  const tone = item.badgeTone ?? 'blue';

                  if (item.disabled) {
                    return (
                      <li key={item.href}>
                        <span
                          aria-disabled="true"
                          title="Restricted by role permissions"
                          className="flex h-9 items-center justify-between gap-2 rounded-[8px] px-2.5 text-[14px] text-[var(--text-tertiary)] opacity-60 cursor-not-allowed select-none"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                            <span className="truncate">{item.label}</span>
                          </span>
                          <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                        </span>
                      </li>
                    );
                  }

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex h-9 items-center justify-between gap-2 rounded-[8px] px-2.5 text-[14px] transition-colors ${
                          active
                            ? 'bg-[var(--bg-active-nav)] font-medium text-[var(--text-primary)]'
                            : 'font-normal text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active
                                ? 'text-[var(--text-primary)]'
                                : 'text-[var(--text-tertiary)]'
                            }`}
                            strokeWidth={1.6}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span
                            title={item.badgeTitle}
                            className={`num inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[12px] font-medium ${BADGE_CLASS_MAP[tone]}`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {sidebarExtra && (
          <div className="mt-5 border-t border-[var(--border-separator)] px-4 pt-4">
            {sidebarExtra}
          </div>
        )}
      </div>

      {/* Footer Utilities */}
      <div className="shrink-0 border-t border-[var(--border-separator)] px-3 py-3 space-y-2">
        {session && (
          <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--border-separator)] bg-[var(--bg-surface)] px-2.5 py-2">
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                {session.displayName}
              </div>
              <div className="text-[12px] text-[var(--text-secondary)] truncate">
                @{session.username}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[6px] border border-[var(--border-control)] bg-[var(--bg-surface-secondary)] px-2 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        <div
          role="group"
          aria-label="Appearance"
          className="grid grid-cols-3 gap-1 rounded-[8px] bg-[var(--bg-surface-secondary)] p-[2px] border border-[var(--border-separator)]"
        >
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                aria-pressed={active}
                className={`flex h-7 items-center justify-center gap-1 rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-separator)]'
                    : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>Reset Demo Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Split-View Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[240px] lg:flex-col border-r border-[var(--border-separator)] bg-[var(--bg-sidebar)]">
        {sidebarBody}
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[var(--overlay-scrim)]"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-[264px] max-w-[82vw] flex-col border-r border-[var(--border-separator)] bg-[var(--bg-sidebar)]">
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[240px]">
        {/* Sticky Unified Toolbar */}
        <header className="sticky top-0 z-20 border-b border-[var(--border-separator)] bg-[var(--bg-canvas)]">
          <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--text-primary)] lg:hidden cursor-pointer"
              >
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <div className="min-w-0">
                <h1 className="text-[22px] sm:text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)] truncate">
                  {pageTitle}
                </h1>
                <p className="text-[13px] text-[var(--text-secondary)] truncate">
                  {pageSubtitle}
                </p>
              </div>
            </div>

            {toolbarRight && (
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                {toolbarRight}
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-5 py-5 sm:px-6 sm:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
