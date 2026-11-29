// Англійська без пропусків (issue #200, F3): у режимі EN пройти головний екран, панель точки, «⋯», підкладку, малювання,
// «Про», онбординг, «Демо», зону, маршрут A → B і нічний режим. На кожному кроці видимий текст (innerText) і доступні
// імена (aria-label, title) видимих елементів — без кирилиці, крім назв міст / місць і атрибуцій джерел (EXCEPT).
// Формат (AC3): дні тижня англійською, «h», «km» — без «год», «км», «пн»…
import { expect, test, type Page } from '@playwright/test';
import cities from '../public/data/static/cities.json' with { type: 'json' };

const CYR = /[Ѐ-ӿ]/;

// Виняток: власні назви. Міста — з cities.json (на карті й у панелі можуть лишатися українською).
const EXCEPT: string[] = [
  ...cities.map((c) => c.name),
];

async function offenders(page: Page): Promise<string[]> {
  return page.evaluate(([re, except]) => {
    const cyr = new RegExp(re);
    const clean = (s: string) => except.reduce((a, x) => a.split(x).join(''), s);
    const bad = (s: string | null) => !!s && cyr.test(clean(s));
    const out: string[] = [];
    for (const l of document.body.innerText.split('\n')) if (bad(l)) out.push(`text: ${l.trim()}`);
    // Те, що видно, але не завжди потрапляє в innerText: пункти списків, підказки полів, підписи SVG.
    for (const el of document.body.querySelectorAll<HTMLElement>('option, svg text')) if (bad(el.textContent)) out.push(`text: ${el.textContent}`);
    for (const el of document.body.querySelectorAll<HTMLElement>('[placeholder], [alt]')) {
      if (el.getClientRects().length === 0) continue;
      for (const a of ['placeholder', 'alt']) { const v = el.getAttribute(a); if (bad(v)) out.push(`${a}: ${v}`); }
    }
    for (const el of document.body.querySelectorAll<HTMLElement | SVGElement>('[aria-label], [title]')) {
      if (el.getClientRects().length === 0) continue; // невидимий
      for (const a of ['aria-label', 'title']) { const v = el.getAttribute(a); if (bad(v)) out.push(`${a}: ${v}`); }
    }
    return [...new Set(out)];
  }, [CYR.source, EXCEPT] as const);
}

const more = (page: Page) => page.locator('.morebtn').click();
/** «Ніч»: на телефоні після #198 — у меню «⋯» шапки; меню закриваємо, щоб не перекривало карту. */
async function night(page: Page) {
  const menu = page.locator('header.status .st-menubtn');
  const phone = await menu.isVisible();
  if (phone) await menu.click();
  await page.locator('.nightbtn').click();
  if (phone && (await menu.getAttribute('aria-expanded')) === 'true') await page.keyboard.press('Escape');
}

test('EN: головний екран, панель, «⋯», підкладка, малювання, «Про», онбординг, Демо, зона, маршрут, ніч — без кирилиці', async ({ page }) => {
  test.setTimeout(120_000);
  const seen: Record<string, string[]> = {};
  const scan = async (step: string) => {
    const b = await offenders(page);
    if (b.length) seen[step] = [...(seen[step] ?? []), ...b.filter((x) => !(seen[step] ?? []).includes(x))];
  };

  await page.addInitScript(() => localStorage.setItem('amber404.lang', 'en'));
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  // Онбординг першого відкриття.
  const tour = page.getByRole('dialog', { name: 'How it works' });
  await expect(tour).toBeVisible();
  for (let i = 0; i < 2; i++) { await scan('onboarding'); await tour.getByRole('button', { name: 'Next' }).click(); }
  await scan('onboarding');
  await tour.getByRole('button', { name: 'Start' }).click();
  await expect(tour).toBeHidden();

  // Головний екран.
  await expect(page.locator('canvas.map')).toBeVisible();
  await scan('main');

  // Панель точки: тап на карту.
  const map = page.locator('canvas.map');
  const box = (await map.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.45);
  await expect(page.locator('.panel .point h2')).toBeVisible();
  await scan('panel');
  // Усі розгортки панелі («Деталі», клімат, таблиці…) — теж видимий текст.
  await page.evaluate(() => document.querySelectorAll('.panel details').forEach((d) => { (d as HTMLDetailsElement).open = true; }));
  await scan('panel');
  // AC3: дні тижня й одиниці — англійською.
  await expect(page.locator('.tl')).toContainText(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/);
  await expect(page.locator('.panel')).toContainText(/\d h\b/);
  // Збережене й форма свого дрона.
  await page.getByRole('button', { name: 'Save weather' }).click();
  // Форма свого дрона — <details> із <summary>, вже розгорнута вище разом з рештою розгорток панелі.
  await expect(page.locator('.panel summary', { hasText: 'Set up my drone' })).toBeVisible();
  await scan('panel');
  // Підказка при наведенні (десктоп).
  if (page.viewportSize()!.width >= 1280) {
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
    await page.waitForTimeout(300);
    await scan('panel');
  }

  // Меню «⋯».
  await more(page);
  await expect(page.locator('.mapmore')).toBeVisible();
  await scan('menu');
  await more(page);

  // Підкладка.
  await page.locator('.basebtn').click();
  await expect(page.locator('.basepanel')).toBeVisible();
  await scan('basemap');
  await page.locator('input[name=basemap][value=own]').click();
  await expect(page.locator('.ovpanel')).toBeVisible();
  await scan('basemap');
  // Форма своєї карти закривається лише з неї самої — перезавантажуємо (мова й пройдений онбординг лишаються).
  await page.reload();
  await expect(page.locator('canvas.map')).toBeVisible();
  await expect(page.locator('.ovpanel')).toBeHidden();

  // Малювання.
  await page.locator('.drawbtn').click();
  await expect(page.locator('.drawpanel')).toBeVisible();
  await scan('draw');
  await page.locator('.drawbtn').click();

  // «Про».
  await more(page);
  await page.locator('.aboutbtn').click();
  const about = page.locator('.about-card');
  await expect(about).toBeVisible();
  await scan('about');
  await page.keyboard.press('Escape');
  await expect(about).toBeHidden();

  // Онбординг з «⋯».
  await more(page);
  await page.locator('.tourbtn').click();
  await expect(tour).toBeVisible();
  await scan('onboarding');
  await tour.getByRole('button', { name: 'Skip' }).click();

  // Зона: на телефоні — у «⋯», підпис розгорнуто.
  if (await page.locator('.zonebtn').isHidden()) await more(page);
  if ((await page.locator('.zonebtn').getAttribute('aria-pressed')) !== 'true') await page.locator('.zonebtn').click();
  else if (await page.locator('.mapmore').isVisible()) await more(page);
  await page.locator('.zonecap button').click();
  await scan('zone');

  // Маршрут A → B.
  const route = page.getByRole('region', { name: /Route/ });
  await route.getByRole('button', { name: 'Pick B on the map' }).click();
  const pick = page.getByTestId('route-pick');
  await scan('route');
  await pick.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const pb = (await pick.boundingBox())!;
  await page.mouse.click(pb.x + pb.width / 2, pb.y + pb.height / 2 + 20);
  await expect(route.getByTestId('cut-bar')).toHaveCount(40);
  await expect(route.getByText('Distance').locator('..')).toContainText(/\d km/);
  await scan('route');

  // Нічний режим.
  await night(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
  await scan('night');
  await night(page);

  // Демо: кожен із 5 кроків.
  await more(page);
  await page.locator('.demobtn').click();
  const cap = page.locator('.demo-cap');
  for (let n = 1; n <= 5; n++) {
    await expect(cap).toContainText(`${n} of 5`, { timeout: 15_000 });
    await scan('demo');
  }

  expect(seen).toEqual({});
});
