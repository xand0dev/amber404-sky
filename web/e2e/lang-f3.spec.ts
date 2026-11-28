// Англійська в карті, шарах і смузі годин (issue #116, F3): після EN — без кирилиці у видимому тексті
// й у доступних іменах (aria-label, title) ряду інструментів, карти, легенди й смуги годин.
// Назви міст малюються на canvas — їх перевіряє unit-тест map/translit.test.ts.
import { expect, test, type Page } from '@playwright/test';

// Онбординг першого відкриття (#166) лягає поверх карти — у цих тестах його вже пройдено.
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('amber404.tour', '1')));

const CYR = /[Ѐ-ӿ]/;

/** Мова з перемикача шапки; на телефоні він у меню «⋯» шапки (#198). */
async function pickLang(page: Page, name: string) {
  const menu = page.locator('header.status .st-menubtn');
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('group', { name: 'Мова інтерфейсу' }).getByRole('button', { name }).click();
}

test('EN: смуга годин, ряд інструментів, карта й легенда — без кирилиці в тексті й aria-label/title', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('header.status')).toBeVisible();
  await pickLang(page, 'EN');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const bad = await page.evaluate((re) => {
    const cyr = new RegExp(re);
    const out: string[] = [];
    for (const root of document.querySelectorAll<HTMLElement>('.mapbarwrap, main.mapwrap, figure.legend, .tl')) {
      for (const el of [root, ...root.querySelectorAll<HTMLElement>('*')]) {
        for (const a of ['aria-label', 'title']) { const v = el.getAttribute(a); if (v && cyr.test(v)) out.push(`${a}: ${v}`); }
      }
      for (const l of root.innerText.split('\n')) if (cyr.test(l)) out.push(`text: ${l}`);
    }
    return out;
  }, CYR.source);
  expect(bad).toEqual([]);
  await expect(page.getByRole('navigation', { name: 'Forecast hour' })).toBeVisible();
  await expect(page.getByRole('toolbar', { name: 'Map tools' })).toBeVisible();
});
