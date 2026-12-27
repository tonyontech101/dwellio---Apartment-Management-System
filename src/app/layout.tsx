import '@fontsource-variable/dm-sans';
import type { Metadata } from 'next';
import './globals.css';
import { DwellioProvider } from '@/lib/store/dwellio-provider';
import { SheetHost } from '@/components/sheets/sheet-host';

export const metadata: Metadata = {
  title: 'Dwellio — Apartment Management Platform',
  description:
    'Multi-role SaaS apartment management platform with dedicated Owner, Staff, Tenant, and Super Admin portals.',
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
          {children}
          <SheetHost />
        </DwellioProvider>
      </body>
    </html>
  );
}
