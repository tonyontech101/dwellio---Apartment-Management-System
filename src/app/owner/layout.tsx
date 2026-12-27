import React from 'react';
import { OwnerShell } from '@/components/shell/owner-shell';

export default function OwnerLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <OwnerShell>{children}</OwnerShell>;
}
