import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AppCtx, type Ctx } from './state';
import { ThemeProvider } from './theme';
import { StatusBar } from './StatusBar';
import { LANG_KEY, LangProvider } from './lang';

vi.mock('./useVerdict', () => ({
  useVerdicts: () => ({ now: { level: 'GO', reasons: ['в межах профілю'] }, window: null, prof: { name: 'Квадрокоптер розвідки', nameEn: 'Recon quadcopter' } }),
}));
afterEach(cleanup);

describe('Given плашка статусу; Then у ній кнопка «Ніч»', () => {
  it('кнопка «Ніч» у header.status', () => {
    const ctx = {
      data: { meta: { mock: true, sources: [], times: ['2026-11-28T09:00:00Z'], generatedAt: new Date().toISOString() } },
      s: { altM: 50 }, set: () => {},
    } as unknown as Ctx;
    const { container } = render(<ThemeProvider><AppCtx.Provider value={ctx}><StatusBar /></AppCtx.Provider></ThemeProvider>);
    const b = screen.getByRole('button', { name: 'Ніч' });
    expect(container.querySelector('header.status')?.contains(b)).toBe(true);
  });
});

// Issue #108: назва дрона на плашці статусу — nameEn в EN, name в UK.
describe('Given назва дрона на плашці статусу', () => {
  const ctx = {
    data: { meta: { mock: true, sources: [], times: ['2026-11-28T09:00:00Z'], generatedAt: new Date().toISOString() } },
    s: { altM: 50 }, set: () => {},
  } as unknown as Ctx;
  const ui = () => render(<LangProvider><ThemeProvider><AppCtx.Provider value={ctx}><StatusBar /></AppCtx.Provider></ThemeProvider></LangProvider>);
  afterEach(() => localStorage.clear());
  it('EN → nameEn', () => {
    localStorage.setItem(LANG_KEY, 'en');
    const { container } = ui();
    expect(container.querySelector('.sub')?.textContent).toContain('Recon quadcopter');
  });
  it('UK → name', () => {
    localStorage.setItem(LANG_KEY, 'uk');
    const { container } = ui();
    expect(container.querySelector('.sub')?.textContent).toContain('Квадрокоптер розвідки');
  });
});

// Issue #87: шапка — велике слово й один рядок «чому»; технічне в «Деталі»; MOCK, вік і статуси джерел — під кнопкою «Джерела».
describe('Given шапка з MOCK і джерелом nodata (issue #87)', () => {
  const ctx = {
    data: { meta: {
      mock: true, times: ['2026-11-28T09:00:00Z'], generatedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
      sources: [
        { id: 'om', name: 'Open-Meteo', status: 'ok', note: '' },
        { id: 'era5', name: 'Copernicus ERA5', status: 'nodata', note: 'немає ключа' },
      ],
    } },
    s: { altM: 50 }, set: () => {},
  } as unknown as Ctx;
  const ui = () => render(<LangProvider><ThemeProvider><AppCtx.Provider value={ctx}><StatusBar /></AppCtx.Provider></ThemeProvider></LangProvider>);
  afterEach(() => localStorage.clear());

  it('AC1: велике слово й лише перша причина в рядку «чому»', () => {
    localStorage.setItem(LANG_KEY, 'uk');
    const { container } = ui();
    expect(container.querySelector('.word')?.textContent).toBe('МОЖНА');
    expect(container.querySelector('.why')?.textContent).toBe('в межах профілю');
  });

  it('AC2: дрон, висота й вікно — у згорнутому розкривачі «Деталі»', () => {
    localStorage.setItem(LANG_KEY, 'uk');
    const { container } = ui();
    const det = container.querySelector('header.status details') as HTMLDetailsElement;
    expect(det).not.toBeNull();
    expect(det.open).toBe(false);
    expect(det.querySelector('summary')?.textContent).toMatch(/Деталі/);
    expect(det.contains(container.querySelector('.sub'))).toBe(true);
  });

  it('AC3: статуси джерел не на плашці; MOCK видно; кнопка «Джерела» з віком розкриває пояснення', () => {
    localStorage.setItem(LANG_KEY, 'uk');
    const { container } = ui();
    expect(container.textContent).not.toMatch(/nodata/);
    expect(screen.getByText('MOCK', { exact: true })).toBeTruthy();
    const b = screen.getByRole('button', { name: /Джерела/ });
    expect(b.getAttribute('aria-expanded')).toBe('false');
    expect(b.textContent).toMatch(/5 хв/);
    expect(b.className).toMatch(/warn/);
    fireEvent.click(b);
    expect(b.getAttribute('aria-expanded')).toBe('true');
    const pop = screen.getByRole('region', { name: 'Джерела' });
    expect(pop.textContent).toMatch(/Copernicus ERA5: немає даних · немає ключа/);
    expect(pop.textContent).toMatch(/Open-Meteo: ок/);
    expect(pop.textContent).toMatch(/MOCK — синтетичні дані/);
    expect(pop.textContent).toMatch(/прогноз 5 хв тому/);
  });

  it('AC5: англійською — Sources / Details', () => {
    localStorage.setItem(LANG_KEY, 'en');
    const { container } = ui();
    expect(container.querySelector('summary')?.textContent).toMatch(/Details/);
    fireEvent.click(screen.getByRole('button', { name: /Sources/ }));
    expect(screen.getByRole('region', { name: 'Sources' }).textContent).toMatch(/Copernicus ERA5: no data · немає ключа/);
  });
});

// Issue #170 AC3: явний індикатор офлайн у шапці, не лише в «Джерелах».
describe('Given немає мережі; Then у шапці «офлайн · дані від HH:MM»', () => {
  it('індикатор у header.status з часом прогнозу', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const ctx = {
      data: { meta: { mock: false, sources: [], times: ['2026-11-28T09:00:00Z'], generatedAt: '2026-11-28T09:05:00Z' } },
      s: { altM: 50 }, set: () => {},
    } as unknown as Ctx;
    const { container } = render(<ThemeProvider><AppCtx.Provider value={ctx}><StatusBar /></AppCtx.Provider></ThemeProvider>);
    expect(container.querySelector('header.status .offbadge')?.textContent).toBe('офлайн · дані від 11:05');
    vi.restoreAllMocks();
  });
});

// Issue #198 AC1: на телефоні «Ніч» і UK/EN — у меню шапки «⋯»; тап ще раз або Esc закриває; одночасно — одна накладка.
// Видимість на телефоні й десктопі — CSS (e2e phone198); тут — стан меню.
describe('Given меню шапки «Вигляд і мова» (issue #198)', () => {
  const ctx = {
    data: { meta: { mock: true, sources: [], times: ['2026-11-28T09:00:00Z'], generatedAt: new Date().toISOString() } },
    s: { altM: 50 }, set: () => {},
  } as unknown as Ctx;
  const ui = () => render(<LangProvider><ThemeProvider><AppCtx.Provider value={ctx}><StatusBar /></AppCtx.Provider></ThemeProvider></LangProvider>);
  afterEach(() => localStorage.clear());

  it('кнопка меню містить «Ніч» і UK/EN; тап, ще тап, Esc', () => {
    localStorage.setItem(LANG_KEY, 'uk');
    const { container } = ui();
    const m = screen.getByRole('button', { name: 'Вигляд і мова' });
    const prefs = container.querySelector('#st-prefs')!;
    expect(m.getAttribute('aria-controls')).toBe('st-prefs');
    expect(prefs.contains(screen.getByRole('button', { name: 'Ніч' }))).toBe(true);
    expect(prefs.contains(screen.getByRole('group', { name: 'Мова інтерфейсу' }))).toBe(true);
    expect(m.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(m);
    expect(m.getAttribute('aria-expanded')).toBe('true');
    expect(prefs.getAttribute('data-open')).toBe('');
    fireEvent.click(m);
    expect(m.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(m);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(m.getAttribute('aria-expanded')).toBe('false');
    expect(prefs.getAttribute('data-open')).toBeNull();
  });

  it('меню й «Джерела» не відкриті одночасно', () => {
    localStorage.setItem(LANG_KEY, 'uk');
    ui();
    const m = screen.getByRole('button', { name: 'Вигляд і мова' });
    const src = screen.getByRole('button', { name: /Джерела/ });
    fireEvent.click(m);
    fireEvent.click(src);
    expect(m.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(m);
    expect(src.getAttribute('aria-expanded')).toBe('false');
  });

  it('англійською — Display and language', () => {
    localStorage.setItem(LANG_KEY, 'en');
    ui();
    expect(screen.getByRole('button', { name: 'Display and language' })).toBeTruthy();
  });
});
