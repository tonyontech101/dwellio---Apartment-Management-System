'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getRoleHomeRoute } from '@/lib/domain/auth';
import { useDwellio } from '@/lib/store/dwellio-provider';

export default function HomeAuthRedirectPage() {
  const router = useRouter();
  const { session, authReady } = useDwellio();

  useEffect(() => {
    if (!authReady) return;
    if (session) {
      router.replace(getRoleHomeRoute(session.role));
    } else {
      router.replace('/login');
    }
  }, [authReady, session, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-[13px] text-[var(--text-secondary)]">
      Loading Dwellio...
    </div>
  );
}
