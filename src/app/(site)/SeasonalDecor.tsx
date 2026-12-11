'use client';

import { useEffect, useState } from 'react';
import './seasonal-decor.css';

type Theme = 'winter' | 'spring' | 'summer' | 'autumn' | 'christmas' | 'newyear' | 'valentine' | 'easter';

// Gregorian Easter Sunday, as a UTC date so the calculation is timezone independent.
function easter(year: number): number {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(year, month - 1, day);
}

function themeFor(now: Date): Theme {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const number = (type: string) => Number(parts.find(part => part.type === type)?.value);
  const year = number('year'), month = number('month'), day = number('day');
  const date = Date.UTC(year, month - 1, day), offset = (date - easter(year)) / 86400000;
  if ((month === 12 && day >= 29) || (month === 1 && day <= 3)) return 'newyear';
  if (month === 12 && day >= 1 && day <= 28) return 'christmas';
  if (month === 2 && day >= 10 && day <= 14) return 'valentine';
  if (offset >= -6 && offset <= 1) return 'easter';
  if (month === 12 || month <= 2) return 'winter';
  if (month <= 5) return 'spring';
  if (month <= 8) return 'summer';
  return 'autumn';
}

const symbols: Record<Theme, string[]> = {
  winter: ['❄', '❅', '❆'], spring: ['✿', '❀', '🌿'], summer: ['☀', '✿', '✦'],
  autumn: ['🍂', '🍁', '✦'], christmas: ['❄', '✦', '❅'], newyear: ['✦', '✧', '★'],
  valentine: ['♥', '♡', '♥'], easter: ['🥚', '🐇', '✿'],
};

export default function SeasonalDecor() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    const update = () => setTheme(themeFor(new Date()));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  if (!theme) return null;
  return <div className={`seasonal seasonal--${theme}`} aria-hidden="true">
    {theme === 'christmas' && <div className="seasonal-lights">{Array.from({ length: 24 }, (_, i) => <i key={i} />)}</div>}
    {theme === 'newyear' && <div className="seasonal-greeting">Happy New Year ✨</div>}
    <div className="seasonal-confetti">{Array.from({ length: 12 }, (_, i) => <span key={i} style={{ left: `${4 + i * 8}%`, animationDelay: `${-i * 1.7}s`, animationDuration: `${13 + i % 4 * 3}s` }}>{symbols[theme][i % symbols[theme].length]}</span>)}</div>
  </div>;
}
