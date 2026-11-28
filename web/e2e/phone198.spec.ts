// Телефон — карта на пів екрана й більше (issue #198, F0): шапка в один рядок ≤ 64 px, «Ніч» і UK/EN — у меню шапки «⋯»,
// атрибуція підкладки — кнопкою «ⓘ Джерела» в куті карти, видима карта ≥ 55 % екрана. Десктоп — як був.
import { expect, test, type Page } from '@playwright/test';

// Онбординг першого відкриття (#166) лягає поверх карти — у цих тестах його вже пройдено.
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('amber404.tour', '1')));

async function open(page: Page) {
  await page.goto('./');
  await expect(page.locator('header.status')).toBeVisible();
  await expect(page.locator('canvas.map')).toBeVisible();
}

const box = async (page: Page, sel: string) => {
  const b = await page.locator(sel).first().boundingBox();
  if (!b) throw new Error(`немає ${sel}`);
  return b;
};

const WORDS = ['НЕМАЄ ДАНИХ', 'ОБЕРЕЖНО', 'NO DATA', 'CAUTION'];

for (const [w, h] of [[390, 844], [400, 800], [375, 812]]) {
  test.describe(`${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h }, hasTouch: true });

    test('AC1: шапка — один рядок ≤ 64 px: слово, вік даних, меню; нічого не обрізано, без горизонтального скролу', async ({ page }) => {
      await open(page);
      const menu = page.locator('header.status').getByRole('button', { name: 'Вигляд і мова' });
      for (const font of ['', 'Arial', 'Verdana']) {
        if (font) await page.addStyleTag({ content: `*{font-family:${font},sans-serif !important}` });
        // Найдовше слово вердикту обома мовами (НЕМАЄ ДАНИХ) — теж в одному рядку й не обрізане.
        for (const word of WORDS) {
          await page.locator('header.status .word').evaluate((e, t) => { e.textContent = t; }, word);
          const tag = `${font || 'типовий'} ${word}`;
          const hb = await box(page, 'header.status');
          expect(hb.height, tag).toBeLessThanOrEqual(64);
          const wb = await box(page, 'header.status .word');
          for (const sel of ['header.status .word', 'header.status .badge.mock', 'header.status .srcbtn', 'header.status .st-menubtn']) {
            const b = await box(page, sel);
            expect(Math.abs(b.y + b.height / 2 - (wb.y + wb.height / 2)), `${tag} ${sel}`).toBeLessThanOrEqual(12);
            expect(b.x, `${tag} ${sel}`).toBeGreaterThanOrEqual(0);
            expect(b.x + b.width, `${tag} ${sel}`).toBeLessThanOrEqual(w);
          }
          const fits = await page.locator('header.status .word').evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1);
          expect(fits, `${tag}: слово обрізане`).toBe(true);
          expect(await page.evaluate(() => document.documentElement.scrollWidth), tag).toBeLessThanOrEqual(w);
        }
      }
      for (const sel of ['header.status .srcbtn', 'header.status .st-menubtn']) {
        const b = await box(page, sel);
        expect(b.height, sel).toBeGreaterThanOrEqual(44);
        expect(b.width, sel).toBeGreaterThanOrEqual(44);
      }
      await expect(menu).toBeVisible();
    });

    test('AC1: «Ніч» і UK/EN — у меню шапки «⋯» (кнопки ≥ 44 px); тап ще раз або Esc — закрити', async ({ page }) => {
      await open(page);
      const menu = page.locator('header.status').getByRole('button', { name: 'Вигляд і мова' });
      const night = page.getByRole('button', { name: 'Ніч', exact: true });
      const lang = page.getByRole('group', { name: 'Мова інтерфейсу' });
      await expect(night).toBeHidden();
      await expect(lang).toBeHidden();
      await menu.tap();
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      for (const b of [night, lang.getByRole('button', { name: 'UK' }), lang.getByRole('button', { name: 'EN' })]) {
        await expect(b).toBeVisible();
        const bb = (await b.boundingBox())!;
        expect(bb.height).toBeGreaterThanOrEqual(44);
        expect(bb.width).toBeGreaterThanOrEqual(44);
        expect(bb.x + bb.width).toBeLessThanOrEqual(w);
      }
      await menu.tap();
      await expect(night).toBeHidden();
      await menu.tap();
      await page.keyboard.press('Escape');
      await expect(night).toBeHidden();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      // Перемикання мови з меню працює.
      await menu.tap();
      await lang.getByRole('button', { name: 'EN' }).tap();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });

    test('AC2: атрибуція підкладки згорнута в «ⓘ Джерела» (≥ 44 px) у кутку карти; тап — розгорнути, ще тап або Esc — згорнути', async ({ page }) => {
      await open(page);
      const btn = page.locator('main.mapwrap').getByRole('button', { name: /Джерела/ });
      const txt = page.locator('.baseattr .attrtxt');
      await expect(btn).toBeVisible();
      await expect(btn).toContainText('ⓘ Джерела');
      await expect(txt).toBeHidden();
      const b = (await btn.boundingBox())!, m = await box(page, 'canvas.map');
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.width).toBeGreaterThanOrEqual(44);
      // Кут карти: правий верхній.
      expect(b.y - m.y).toBeLessThanOrEqual(8);
      expect(m.x + m.width - (b.x + b.width)).toBeLessThanOrEqual(8);
      await btn.tap();
      await expect(btn).toHaveAttribute('aria-expanded', 'true');
      await expect(txt).toBeVisible();
      await expect(txt).toContainText('Copernicus DEM');
      await btn.tap();
      await expect(txt).toBeHidden();
      await btn.tap();
      await expect(txt).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(txt).toBeHidden();
      await expect(btn).toHaveAttribute('aria-expanded', 'false');
    });

    test('AC3: видима висота карти без прокрутки ≥ 55 % екрана', async ({ page }) => {
      await open(page);
      const m = await box(page, 'canvas.map');
      const visible = Math.min(m.y + m.height, h) - Math.max(m.y, 0);
      expect(visible / h).toBeGreaterThanOrEqual(0.55);
    });
  });
}

test.describe('1280×800', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('AC1/AC2: на десктопі — як було: «Ніч» і UK/EN у шапці, атрибуція відкрита, без кнопок телефона', async ({ page }) => {
    await open(page);
    await expect(page.getByRole('button', { name: 'Ніч', exact: true })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Мова інтерфейсу' })).toBeVisible();
    await expect(page.locator('header.status .st-menubtn')).toBeHidden();
    await expect(page.locator('.baseattr .attrbtn')).toBeHidden();
    await expect(page.locator('.baseattr .attrtxt')).toBeVisible();
    await expect(page.locator('.baseattr .attrtxt')).toContainText('Copernicus DEM');
  });
});
