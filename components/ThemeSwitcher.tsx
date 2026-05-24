'use client';

import { useState, useEffect } from 'react';

type Theme = 'dark' | 'light' | 'soothing';

const THEMES: { value: Theme; label: string; icon: string }[] = [
  { value: 'light', label: 'Light', icon: '☀️' },
  { value: 'dark', label: 'Dark', icon: '🌙' },
  { value: 'soothing', label: 'Soothing', icon: '🌿' },
];

export default function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>('dark');

  useEffect(() => {
    const saved = (localStorage.getItem('student-hub-theme') as Theme) ?? 'dark';
    setTheme(saved);
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  function applyTheme(next: Theme) {
    setTheme(next);
    localStorage.setItem('student-hub-theme', next);
    document.documentElement.setAttribute('data-theme', next);
  }

  return (
    <div className="theme-switcher" role="group" aria-label="Choose theme">
      {THEMES.map(({ value, label, icon }) => (
        <button
          key={value}
          className={`theme-btn${theme === value ? ' active' : ''}`}
          data-theme={value}
          title={label}
          aria-pressed={theme === value}
          onClick={() => applyTheme(value)}
          type="button"
        >
          {icon}
        </button>
      ))}
    </div>
  );
}
