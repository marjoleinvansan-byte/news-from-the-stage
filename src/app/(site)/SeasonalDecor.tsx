'use client';

import { useEffect, useState } from 'react';
import { decorationFor, decorationPreviews, type Decoration, type Holiday, type Season } from '@/lib/seasonal-calendar';
import './seasonal-decor.css';

const symbols: Record<Season | Holiday, string[]> = {
  winter: ['❄', '❅', '❆'], spring: ['✿', '❀', '🌿'], summer: ['☀', '✿', '✦'], autumn: ['🍂', '🍁', '✦'],
  christmas: ['✦', '✧', '★'], newyear: ['✦', '✧', '★'], valentine: ['♥', '♡', '♥'], easter: ['🥚', '🐇', '✿'], halloween: ['🎃', '👻', '✦'],
};

function Falling({ theme, festive = false }: { theme: Season | Holiday; festive?: boolean }) {
  const count = festive ? 8 : 12;
  return <div className={`seasonal-confetti seasonal--${theme}`}>
    {Array.from({ length: count }, (_, i) => <span key={i} style={{ left: `${4 + i * (92 / count)}%`, animationDelay: `${-i * 1.7}s`, animationDuration: `${13 + i % 4 * 3}s` }}>{symbols[theme][i % symbols[theme].length]}</span>)}
  </div>;
}

export default function SeasonalDecor() {
  const [decoration, setDecoration] = useState<Decoration | null>(null);
  useEffect(() => {
    const update = () => {
      const preview = new URLSearchParams(window.location.search).get('decoratie');
      setDecoration((preview && Object.hasOwn(decorationPreviews, preview) ? decorationPreviews[preview] : null) || decorationFor(new Date()));
    };
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  if (!decoration) return null;
  return <>
    {decoration.holiday === 'newyear' && <div className="seasonal-greeting">Happy New Year ✨</div>}
    {(decoration.season === 'spring' || decoration.season === 'summer') && <div className={`seasonal-garland seasonal-garland--${decoration.season}`}>
      {Array.from({ length: 5 }, (_, i) => <span aria-hidden="true" key={`left-${i}`}>{(decoration.season === 'spring' ? ['🌸', '🌼', '🌷', '🌿', '🌸'] : ['☀️', '🌻', '🌼', '🌞', '🌻'])[i]}</span>)}
      {decoration.holiday === 'easter' && <strong className="seasonal-easter-greeting">🥚 Vrolijk Pasen! 🥚</strong>}
      {Array.from({ length: 5 }, (_, i) => <span aria-hidden="true" key={`right-${i}`}>{(decoration.season === 'spring' ? ['🌿', '🌷', '🌼', '🌸', '🌿'] : ['🌼', '🌞', '🌻', '☀️', '🌼'])[i]}</span>)}
    </div>}
    {decoration.holiday === 'halloween' && <div className="holiday-banner holiday-banner--halloween"><span aria-hidden="true">🎃 👻 🕸️</span><strong>Happy Halloween!</strong><span aria-hidden="true">🕸️ 👻 🎃</span></div>}
    {decoration.holiday === 'valentine' && <div className="holiday-banner holiday-banner--valentine"><span aria-hidden="true">♥ ♡ ♥</span><strong>Fijne Valentijn!</strong><span aria-hidden="true">♥ ♡ ♥</span></div>}
    <div className="seasonal" aria-hidden="true">
      {decoration.holiday === 'christmas' && <div className="seasonal-lights">{Array.from({ length: 24 }, (_, i) => <i key={i} />)}</div>}
      {(decoration.season === 'winter' || decoration.season === 'autumn') && <Falling theme={decoration.season} />}
      {decoration.holiday === 'newyear' && <div className="seasonal-fireworks"><i /><i /><i /></div>}
    </div>
  </>;
}
