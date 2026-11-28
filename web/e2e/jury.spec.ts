// Issue #202: демо SPEC §3 очима журі — 390×844 (дотик) і 1280×800, uk і en. Перше відкриття → онбординг «Пропустити» →
// вітер 120 м → FPV 7″, 50 м, «Можна летіти» → тап під Полтавою → вердикт, причини, вікно → ▶ 48 год і пауза →
// Galileo й клімат ERA5 у панелі → «⋯» → «▶ Демо» до кінця. На кожному кроці: без console.error / pageerror,
// кнопки натискаються без force (Playwright перевіряє, що їх ніщо не перекриває), без горизонтального скролу.
// Знімки кроків (uk) — у specs/F0/img/jury-*.png, лише з JURY_SHOTS=1, щоб CI не переписував файли.
import { expect, test, type Page } from '@playwright/test';
import { DEMO_TOTAL_MS } from '../src/core/demo';

const VIEWS = [
  { id: '390', viewport: { width: 390, height: 844 }, hasTouch: true },
  { id: '1280', viewport: { width: 1280, height: 800 }, hasTouch: false },
] as const;

const TXT = {
  uk: { skip: 'Пропустити', tour: 'Як це працює', go: 'Можна летіти', play: 'Програти 48 год', pause: 'Пауза', more: 'Ще інструменти', demo: 'Демо', climate: 'Клімат Copernicus ERA5', poltava: 'Полтава', step: (n: number) => `${n} з 5` },
  en: { skip: 'Skip', tour: 'How it works', go: 'Can fly', play: 'Play 48 h', pause: 'Pause', more: 'More tools', demo: 'Demo', climate: 'Copernicus ERA5 climate', poltava: 'Poltava', step: (n: number) => `${n} of 5` },
} as const;

/** SPEC §3 крок 3: «під Полтавою». */
const POINT = { lat: 49.59, lon: 34.55 };

/** Чи перекриває підпис демо-туру елемент (або елемент поза екраном). */
async function hidden(page: Page, sel: string) {
  return page.evaluate((s) => {
    const cap = document.querySelector('.demo-cap')?.getBoundingClientRect();
    const r = document.querySelector(s)?.getBoundingClientRect();
    if (!r || !cap) return 'немає';
    if (r.top < 0 || r.bottom > innerHeight) return 'поза екраном';
    return r.bottom > cap.top && cap.bottom > r.top && r.right > cap.left && cap.right > r.left ? 'під підписом' : '';
  }, sel);
}

/** Без горизонтального скролу сторінки. */
async function noHScroll(page: Page, step: string) {
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(r.sw, `${step}: горизонтальний скрол`).toBeLessThanOrEqual(r.cw);
}

/** Екранні координати (відносно canvas) для lat/lon: проєкція афінна, тож обертаємо unproject з трьох точок. */
async function mapXY(page: Page, lat: number, lon: number) {
  return page.locator('canvas.map').evaluate((cv: HTMLCanvasElement & { unproject?: (x: number, y: number) => [number, number] }, p) => {
    const [la0, lo0] = cv.unproject!(0, 0), [, lo1] = cv.unproject!(100, 0), [la2] = cv.unproject!(0, 100);
    return { x: ((p.lon - lo0) / (lo1 - lo0)) * 100, y: ((p.lat - la0) / (la2 - la0)) * 100 };
  }, { lat, lon });
}

for (const v of VIEWS) {
  for (const lang of ['uk', 'en'] as const) {
    test.describe(`${v.id} ${lang}`, () => {
      test.use({ viewport: v.viewport, hasTouch: v.hasTouch, locale: lang === 'uk' ? 'uk-UA' : 'en-US' });

      test('журі: SPEC §3 від першого відкриття до кінця «▶ Демо» без перешкод', async ({ page }, info) => {
        // Розміри задано тут — достатньо одного проєкту playwright.
        test.skip(info.project.name !== 'desktop-1280', 'розміри й мова — у test.use');
        test.setTimeout(DEMO_TOTAL_MS + 90_000);
        const L = TXT[lang];
        const errors: string[] = [];
        page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
        page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
        let n = 0;
        const step = async (name: string) => {
          expect(errors, `${name}: помилки консолі`).toEqual([]);
          await noHScroll(page, name);
          n += 1;
          if (process.env.JURY_SHOTS && lang === 'uk') await page.screenshot({ path: `../specs/F0/img/jury-${v.id}-${n}-${name}.png` });
        };

        // 1. Перше відкриття: заставка згасає, онбординг — «Пропустити».
        await page.goto('./');
        const tour = page.getByRole('dialog', { name: L.tour });
        await expect(tour).toBeVisible();
        await page.getByRole('button', { name: L.skip }).click();
        await expect(tour).toBeHidden();
        await expect(page.locator('.splash')).toHaveCount(0);
        await step('open');

        // 2. Вітер на 120 м.
        const alt = page.locator('.panel input[type=range]');
        await alt.fill('120');
        await expect(page.locator('.panel .row b')).toHaveText(/^120 /);
        await step('wind120');

        // 3. FPV 7″, 50 м, шар «Можна летіти».
        await page.locator('.panel select').selectOption('fpv7');
        await alt.fill('50');
        await expect(page.locator('.panel .row b')).toHaveText(/^50 /);
        await page.getByRole('radio', { name: L.go }).click();
        await expect(page.getByRole('radio', { name: L.go })).toHaveAttribute('aria-checked', 'true');
        await step('go');

        // 4. Тап під Полтавою → вердикт, причини й «Найближче вікно».
        const map = page.locator('canvas.map');
        await map.scrollIntoViewIfNeeded();
        const pos = await mapXY(page, POINT.lat, POINT.lon);
        if (v.hasTouch) await map.tap({ position: pos }); else await map.click({ position: pos });
        const point = page.locator('.panel .point');
        await expect(point.locator('h2')).toHaveText(L.poltava);
        const verdict = point.locator('[data-testid=point-level]');
        // #171: причини — рядок «чому» в герої й чипи (найгірша перша), окремого списку .reasons більше немає.
        const reasons = point.getByTestId('hero-why');
        const chips = page.getByTestId('chips');
        const win = point.locator('.win');
        // Телефон: панель під картою — щонайбільше один скрол до неї, далі все в одному екрані.
        if (v.hasTouch) await point.evaluate((e) => e.scrollIntoView({ block: 'start' }));
        for (const [name, el] of [['вердикт', verdict], ['причини', reasons], ['чипи', chips], ['вікно', win]] as const) {
          await expect(el, name).toBeVisible();
          await expect(el, name).toBeInViewport({ ratio: 1 });
        }
        await step('point');

        // 5. ▶ 48 год і пауза.
        const tl = page.locator('.tl');
        await tl.scrollIntoViewIfNeeded();
        const hourOn = page.locator('.hours .on');
        const h0 = await hourOn.getAttribute('aria-label');
        await page.getByRole('button', { name: L.play }).click();
        await expect(hourOn).not.toHaveAttribute('aria-label', h0 ?? '');
        await page.getByRole('button', { name: L.pause }).click();
        await expect(page.getByRole('button', { name: L.play })).toBeVisible();
        await step('play');

        // 6. Galileo й клімат ERA5 у панелі.
        const gal = point.locator('.vals div').filter({ hasText: 'Galileo' });
        await gal.scrollIntoViewIfNeeded();
        await expect(gal).toContainText('PDOP');
        await expect(gal).toBeInViewport();
        const climate = page.getByRole('region', { name: L.climate });
        await climate.scrollIntoViewIfNeeded();
        await expect(climate.locator('[data-testid=cl-month]')).toBeInViewport();
        await step('space');

        // 7. «⋯» → «▶ Демо» доходить до кінця.
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.getByRole('button', { name: L.more }).click();
        await page.getByRole('button', { name: L.demo, exact: true }).click();
        const cap = page.locator('.demo-cap');
        await expect(cap).toBeVisible();
        // Те, про що говорить підпис, видно повністю й не під ним: вердикт і вікно (крок 3), клімат ERA5 (крок 5).
        await expect(cap).toContainText(L.step(3), { timeout: 15_000 });
        for (const sel of ['.panel .point [data-testid=point-level]', '.panel .point [data-testid=hero-why]', '.panel .point .win']) {
          await expect.poll(() => hidden(page, sel), { message: `демо, крок 3: ${sel}`, timeout: 4_000 }).toBe('');
        }
        await expect(cap).toContainText(L.step(5), { timeout: DEMO_TOTAL_MS });
        await expect.poll(() => hidden(page, '.panel .climate [data-testid=cl-month]'), { message: 'демо, крок 5: клімат', timeout: 4_000 }).toBe('');
        await expect.poll(() => hidden(page, '.panel .climate svg'), { message: 'демо, крок 5: графік клімату', timeout: 4_000 }).toBe('');
        await step('demo');
        await expect(cap).toBeHidden({ timeout: 15_000 });
        await expect(page.locator('.panel .point h2')).toHaveText(L.poltava);
        await step('end');
      });
    });
  }
}
