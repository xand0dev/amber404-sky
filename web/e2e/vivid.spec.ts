// Issue #197: поле вітру всередині України яскраве — без «вибілювання» світлою підкладкою; віньєтка лише поза Україною.
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('amber404.tour', '1')));

const INSIDE: [number, number][] = [[50.45, 30.52], [49.84, 24.03], [48.46, 35.04], [46.48, 30.72], [49.99, 36.23]]; // Київ, Львів, Дніпро, Одеса, Харків
const OUTSIDE: [number, number][] = [[51.6, 22.6], [45.4, 24.4], [43.6, 34.0]]; // Польща, Румунія, Чорне море
const CARPATHIANS: [number, number][] = [[48.3, 24.2]];

/** Медіани латок 11×11 у точках зі знімка екрана (підкладка + поле + віньєтка разом): HSL S, світлість 0…255, RGB;
 *  sd — міжквартильний розкид світлості (тінь рельєфу; тонкі стрілки й ріки його не зсувають). */
async function patches(page: Page, pts: [number, number][]): Promise<{ s: number; l: number; sd: number; rgb: number[] }[]> {
  const cv = page.locator('canvas.map');
  const xy = await cv.evaluate((c: HTMLCanvasElement & { unproject?: (x: number, y: number) => [number, number] }, ps) => {
    const [la0, lo0] = c.unproject!(0, 0), [la1, lo1] = c.unproject!(c.clientWidth, c.clientHeight);
    return ps.map(([la, lo]) => [((lo - lo0) / (lo1 - lo0)) * c.clientWidth, ((la - la0) / (la1 - la0)) * c.clientHeight]);
  }, pts);
  const png = (await page.screenshot({ clip: (await cv.boundingBox())! })).toString('base64');
  return page.evaluate(async ([b64, ps]) => {
    const img = new Image();
    await new Promise((r) => { img.onload = r; img.src = `data:image/png;base64,${b64}`; });
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0);
    const med = (v: number[]) => v.sort((p, q) => p - q)[v.length >> 1];
    return (ps as number[][]).map(([x, y]) => {
      const d = ctx.getImageData(Math.round(x) - 5, Math.round(y) - 5, 11, 11).data, S: number[] = [], L: number[] = [], ch: number[][] = [[], [], []];
      for (let i = 0; i < d.length; i += 4) {
        const mx = Math.max(d[i], d[i + 1], d[i + 2]) / 255, mn = Math.min(d[i], d[i + 1], d[i + 2]) / 255, l = (mx + mn) / 2;
        S.push(mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)));
        L.push(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
        for (let k = 0; k < 3; k++) ch[k].push(d[i + k]);
      }
      const q = [...L].sort((p, r) => p - r), sd = q[Math.round(q.length * 0.75)] - q[Math.round(q.length * 0.25)];
      return { s: med(S), l: med(L), sd, rgb: ch.map(med) };
    });
  }, [png, xy] as const);
}
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const saturation = async (page: Page, pts: [number, number][]) => mean((await patches(page, pts)).map((p) => p.s));

async function open(page: Page, base: string, night = false, wxTransp = 40) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(([b, n, t]) => {
    localStorage.setItem('amber404.tour', '1');
    localStorage.setItem('amber-basemap', JSON.stringify({ base: b, wxTransp: t }));
    if (n) localStorage.setItem('amber404.night', '1');
  }, [base, night, wxTransp] as const);
  await page.goto('./');
  if (base !== 'none') await expect(page.locator(`canvas.basemap[data-drawn="${base}"]`)).toBeVisible();
  await page.waitForTimeout(300);
}

for (const vp of [{ width: 1280, height: 800 }, { width: 400, height: 800 }]) {
  test.describe(`${vp.width}×${vp.height}`, () => {
    test.use({ viewport: vp });

    test('AC1: Рельєф + Вітер — насиченість поля в Україні ≥ поза нею', async ({ page }) => {
      await open(page, 'relief');
      const inS = await saturation(page, INSIDE), outS = await saturation(page, OUTSIDE);
      expect(inS, `в Україні ${inS.toFixed(3)}, поза ${outS.toFixed(3)}`).toBeGreaterThanOrEqual(outS);
    });

    test('AC2: у кордоні поверх поля немає світлої заливки — там темніше за голий рельєф', async ({ page }) => {
      await open(page, 'relief', false, 100); // 100 % прозорості — видно сам рельєф
      const bare = mean((await patches(page, INSIDE)).map((p) => p.l));
      const p2 = await page.context().newPage();
      await open(p2, 'relief');
      expect(mean((await patches(p2, INSIDE)).map((p) => p.l))).toBeLessThan(bare);
    });

    test('AC3: повзунок прозорості працює (більше прозорості → поле слабше), рельєф під полем видно', async ({ page }) => {
      const S: number[] = [];
      for (const t of [0, 40, 80]) {
        const p = await page.context().newPage();
        await open(p, t === 40 ? 'none' : 'relief', false, t);
        if (t === 40) {
          // Карпати: на «Рельєфі» в латці видно тінь гір (розкид світлості), без підкладки — гладке поле.
          const flat = (await patches(p, CARPATHIANS))[0].sd;
          await open(p, 'relief');
          const hill = (await patches(p, CARPATHIANS))[0].sd;
          expect(hill).toBeGreaterThan(flat + 1);
        }
        S.push(await saturation(p, INSIDE));
      }
      expect(S[0]).toBeGreaterThan(S[1]);
      expect(S[1]).toBeGreaterThan(S[2]);
    });

    test('AC4: нічний режим на Рельєфі — у кордоні й поза ним лише червоні відтінки', async ({ page }) => {
      await open(page, 'relief', true);
      for (const { rgb: [r, g, b] } of await patches(page, [...INSIDE, ...OUTSIDE])) {
        expect(g, `${r},${g},${b}`).toBeLessThanOrEqual(r / 2 + 2);
        expect(b, `${r},${g},${b}`).toBeLessThanOrEqual(r / 2 + 2);
      }
    });

    for (const base of ['none', 'satellite']) {
      test(`AC4: «${base}» — поле в Україні не блідіше, ніж поза нею`, async ({ page }) => {
        await open(page, base);
        expect(await saturation(page, INSIDE)).toBeGreaterThanOrEqual(await saturation(page, OUTSIDE));
      });
    }
  });
}
