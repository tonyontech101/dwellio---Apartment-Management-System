import React from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { TenantShell } from '@/components/shell/tenant-shell';

export default function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="tenant">
      <TenantShell>{children}</TenantShell>
    </RoleGuard>
  );
}
