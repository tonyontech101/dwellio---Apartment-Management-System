import type { Metadata } from 'next';
import './globals.css';
import { DwellioProvider } from '@/lib/store/dwellio-provider';
import { AppShell } from '@/components/shell/app-shell';
import { SheetHost } from '@/components/sheets/sheet-host';

export const metadata: Metadata = {
  title: 'Dwellio — Apartment Management',
  description:
    'Owner dashboard for real-time apartment revenue, rent collection, occupancy, transactions, and tenant concerns.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <DwellioProvider>
          <AppShell sheetHost={<SheetHost />}>{children}</AppShell>
        </DwellioProvider>
      </body>
    </html>
  );
}
