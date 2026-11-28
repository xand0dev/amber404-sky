// Показ часу в київському часі (SPEC §7.5).
const DAYS = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
// #175: створення Intl.DateTimeFormat дороге (~1,4 с на першому екрані телефона) — один форматер і кеш за ISO-рядком.
let fmt: Intl.DateTimeFormat | null = null;
const cache = new Map<string, { day: string; hm: string; wd: number }>();
/** Київські день тижня (0 = нд) і «ГГ:ХХ» для ISO-часу. */
export function kyivParts(iso: string): { day: string; hm: string; wd: number } {
  const hit = cache.get(iso);
  if (hit) return hit;
  fmt ??= new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const parts = Object.fromEntries(fmt.formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  const r = { day: DAYS[wd], hm: `${parts.hour}:${parts.minute}`, wd };
  if (cache.size > 2000) cache.clear();
  cache.set(iso, r);
  return r;
}
export function kyivHM(iso: string): string { return kyivParts(iso).hm; }
export function kyivDayHM(iso: string): string { const p = kyivParts(iso); return `${p.day} ${p.hm}`; }
export function windowText(w: { start: string; end: string; hours: number } | null, lastIso: string): string {
  if (!w) return `Немає вікна ≥ 2 год до ${kyivDayHM(lastIso)}`;
  return `${kyivDayHM(w.start)} – ${kyivHM(w.end)} · ${w.hours} год`;
}
