export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type Holiday = 'christmas' | 'newyear' | 'valentine' | 'easter' | 'halloween';
export type Decoration = { season: Season; holiday?: Holiday };

function easter(year: number): number {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  return Date.UTC(year, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}

export function decorationFor(now: Date): Decoration {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const number = (type: string) => Number(parts.find(part => part.type === type)?.value);
  const year = number('year'), month = number('month'), day = number('day');
  const offset = (Date.UTC(year, month - 1, day) - easter(year)) / 86400000;
  const season: Season = month <= 2 || month >= 11 ? 'winter' : month <= 5 ? 'spring' : month < 9 || (month === 9 && day < 15) ? 'summer' : 'autumn';
  let holiday: Holiday | undefined;
  if (month === 12 && day >= 7 && day <= 26) holiday = 'christmas';
  else if (month === 1 && day <= 10) holiday = 'newyear';
  else if (month === 2 && day <= 15) holiday = 'valentine';
  else if (month === 10 && day === 31) holiday = 'halloween';
  else if (offset === 0 || offset === 1) holiday = 'easter';
  return { season, holiday };
}

export const decorationPreviews: Record<string, Decoration> = {
  winter: { season: 'winter' }, lente: { season: 'spring' }, zomer: { season: 'summer' }, herfst: { season: 'autumn' },
  kerst: { season: 'winter', holiday: 'christmas' }, nieuwjaar: { season: 'winter', holiday: 'newyear' },
  valentijn: { season: 'winter', holiday: 'valentine' }, pasen: { season: 'spring', holiday: 'easter' },
  halloween: { season: 'autumn', holiday: 'halloween' },
};
