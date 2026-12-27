import React from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { OwnerShell } from '@/components/shell/owner-shell';

export default function OwnerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <RoleGuard allowedRole="owner">
      <OwnerShell>{children}</OwnerShell>
    </RoleGuard>
  );
}
