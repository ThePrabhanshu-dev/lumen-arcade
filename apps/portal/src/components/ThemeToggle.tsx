'use client';

import { useEffect } from 'react';

const STORAGE_KEY = 'lumen:portal:theme';

function readSavedTheme(): 'light' | 'dark' | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function systemTheme(): 'light' | 'dark' {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeToggle() {
  useEffect(() => {
    const saved = readSavedTheme();
    if (saved) document.documentElement.dataset.theme = saved;
    else delete document.documentElement.dataset.theme;
  }, []);

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label="Toggle light and dark theme"
      title="Toggle light and dark theme"
      onClick={() => {
        const current = document.documentElement.dataset.theme ?? systemTheme();
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        try {
          window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // The theme still changes for this page view.
        }
      }}
    >
      <span aria-hidden="true">◐</span>
      <span className="theme-toggle__label">Theme</span>
    </button>
  );
}
