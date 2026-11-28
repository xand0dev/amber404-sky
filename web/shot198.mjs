import { chromium } from '@playwright/test';
const [url, tag] = process.argv.slice(2);
const b = await chromium.launch();
for (const [w, h] of [[400, 800], [1280, 800], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: w < 1000, locale: 'uk-UA' });
  await p.addInitScript(() => localStorage.setItem('amber404.tour', '1'));
  await p.goto(url); await p.waitForSelector('canvas.map'); await p.waitForTimeout(1500);
  const hd = await p.locator('header.status').boundingBox(), m = await p.locator('canvas.map').boundingBox();
  console.log(tag, `${w}x${h}`, 'header', hd.height, 'map', m.y, m.height, ((Math.min(m.y + m.height, h) - m.y) / h).toFixed(3));
  if (w !== 390) await p.screenshot({ path: `/Users/oleksandr/amber-runs/issue-198/specs/F0/img/198-${tag}-${w}x${h}.png` });
  await p.close();
}
await b.close();
