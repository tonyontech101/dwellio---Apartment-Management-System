'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Monitor, Moon, Sun } from 'lucide-react';
import {
  DEMO_ACCOUNTS,
  getRoleHomeRoute,
  getRoleLabel,
  type AuthRole,
} from '@/lib/domain/auth';
import type { ThemeMode } from '@/lib/domain/types';
import { useDwellio } from '@/lib/store/dwellio-provider';
import { DwellioMark } from '@/components/shell/portal-frame';
import { StatusBadge, type BadgeTone } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

const THEME_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Auto', icon: Monitor },
];

const ROLE_TONE: Record<AuthRole, BadgeTone> = {
  owner: 'blue',
  staff: 'neutral',
  tenant: 'green',
  admin: 'orange',
};

export default function LoginPage() {
  const router = useRouter();
  const { session, authReady, signIn, theme, setTheme } = useDwellio();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authReady && session) {
      router.replace(getRoleHomeRoute(session.role));
    }
  }, [authReady, session, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter both your username and password.');
      return;
    }
    const result = signIn(username, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    router.replace(result.homeRoute);
  };

  const handleFillDemo = (demoUser: string, demoPass: string) => {
    setUsername(demoUser);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Bar */}
      <header className="border-b border-[var(--border-separator)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <DwellioMark size={28} />
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                Dwellio
              </span>
              <span className="text-[13px] text-[var(--text-secondary)]">
                Apartment Management
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Appearance"
            className="inline-grid grid-cols-3 gap-1 rounded-[8px] border border-[var(--border-separator)] bg-[var(--bg-surface-secondary)] p-[2px]"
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
                  className={`flex h-7 items-center justify-center gap-1 rounded-[6px] px-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border border-[var(--border-separator)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Centered Sign-In Area */}
      <main className="mx-auto flex w-full max-w-[960px] flex-1 items-center justify-center px-5 py-8 sm:px-6 sm:py-10">
        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-12 md:items-start">
          {/* Left: Sign-In Card */}
          <Card className="p-6 md:col-span-6">
            <div className="mb-5">
              <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
                Sign in to Dwellio
              </h1>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Your account automatically opens your assigned portal and permissions.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-username"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  placeholder="owner"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) setError('');
                  }}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-error' : undefined}
                  className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[14px] text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'login-error' : undefined}
                    className="h-10 w-full rounded-[8px] border border-[var(--border-control)] bg-[var(--bg-surface)] pl-3 pr-10 text-[14px] text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.75} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  id="login-error"
                  role="alert"
                  className="rounded-[8px] border border-[var(--tint-red)] bg-[var(--status-red-bg)] px-3 py-2 text-[13px] font-medium text-[var(--status-red-text)]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="h-10 w-full rounded-[8px] bg-[var(--tint-blue)] px-4 text-[14px] font-medium text-white hover:bg-[var(--tint-blue-hover)] transition-colors cursor-pointer"
              >
                Sign In
              </button>
            </form>
          </Card>

          {/* Right: Static Demo Credentials Reference */}
          <Card className="p-5 md:col-span-6">
            <div className="pb-3 border-b border-[var(--border-row)]">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
                Demo credentials
              </h2>
              <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                Select any account below to prefill its username and password.
              </p>
            </div>

            <ul className="divide-y divide-[var(--border-row)]">
              {DEMO_ACCOUNTS.map((account) => {
                const isFilled = username.trim().toLowerCase() === account.username;
                return (
                  <li key={account.username}>
                    <button
                      type="button"
                      onClick={() =>
                        handleFillDemo(account.username, account.password)
                      }
                      className={`flex w-full items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-[8px] text-left transition-colors cursor-pointer ${
                        isFilled
                          ? 'bg-[var(--tint-blue-soft)]'
                          : 'hover:bg-[var(--bg-surface-secondary)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-medium text-[var(--text-primary)]">
                            {account.displayName}
                          </span>
                          <StatusBadge
                            label={getRoleLabel(account.role)}
                            tone={ROLE_TONE[account.role]}
                          />
                        </div>
                        <div className="mt-0.5 text-[13px] text-[var(--text-secondary)] truncate">
                          {account.subtitle}
                        </div>
                      </div>

                      <div className="num shrink-0 text-right text-[13px]">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {account.username}
                        </div>
                        <div className="text-[var(--text-secondary)]">
                          {account.password}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </main>
    </div>
  );
}
