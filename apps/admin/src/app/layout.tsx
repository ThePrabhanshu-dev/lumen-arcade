import './globals.css';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Lumen Admin',
  description: 'Internal publishing console for Lumen Arcade.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main className="admin-shell">{children}</main>
      </body>
    </html>
  );
}
