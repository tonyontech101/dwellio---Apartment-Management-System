import React from 'react';
import { StaffShell } from '@/components/shell/staff-shell';

export default function StaffPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StaffShell>{children}</StaffShell>;
}
