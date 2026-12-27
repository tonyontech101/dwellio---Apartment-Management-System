'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getRoleHomeRoute, type AuthRole } from '@/lib/domain/auth';
import { useDwellio } from '@/lib/store/dwellio-provider';

interface RoleGuardProps {
  allowedRole: AuthRole;
  children: React.ReactNode;
}

export function RoleGuard({ allowedRole, children }: RoleGuardProps) {
  const router = useRouter();
  const { session, authReady } = useDwellio();

  useEffect(() => {
    if (!authReady) return;
    if (!session) {
      router.replace('/login');
      return;
    }
    if (session.role !== allowedRole) {
      router.replace(getRoleHomeRoute(session.role));
    }
  }, [authReady, session, allowedRole, router]);

  if (!authReady || !session || session.role !== allowedRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-[13px] text-[var(--text-secondary)]">
        Checking session...
      </div>
    );
  }

  return <>{children}</>;
}
