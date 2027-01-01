'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { BrandMark } from '@lumen/ui';

import { ThemeToggle } from './ThemeToggle';

const NAV = [
  { href: '/games/', label: 'All games' },
  { href: '/new/', label: 'New' },
  { href: '/#indian-games', label: 'Indian games' },
  { href: '/#mobile-games', label: 'Mobile' },
  { href: '/search/', label: 'Search' },
  { href: '/about/', label: 'About' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const isCurrent = (href: string): boolean =>
    pathname === href || pathname === href.replace(/\/$/, '');

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="site-header__brand" aria-label="Lumen Arcade home">
          <BrandMark />
        </Link>
        <nav className="site-nav" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrent(item.href) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
