import React from 'react';
import { TenantShell } from '@/components/shell/tenant-shell';

export default function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TenantShell>{children}</TenantShell>;
}
