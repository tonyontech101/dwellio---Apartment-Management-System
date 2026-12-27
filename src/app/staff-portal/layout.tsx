import React from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { StaffShell } from '@/components/shell/staff-shell';

export default function StaffPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="staff">
      <StaffShell>{children}</StaffShell>
    </RoleGuard>
  );
}
