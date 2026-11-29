// @vitest-environment node
// Issue #89: підписи міст не налазять один на одного (Житомир / Київ, Одеса / Миколаїв / Херсон на 400 px).
import { describe, expect, it } from 'vitest';
import cities from '../../../public/data/static/cities.json';
import { FULL_VIEW, makeProjection } from '../../core';
import { labelStyle, measureLabel } from './labels';
import { cityPriority, markerBounds, placeLabels, type Box, type Placed } from '../../core/labels';

const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const W = 400, H = 464; // карта на телефоні 400×800 (#85)
const CHAR = 7; // ширина літери 12 px шрифту — оцінка для тесту

describe('placeLabels', () => {
  it('один підпис — праворуч угорі від точки, як раніше', () => {
    const [p] = placeLabels([{ x: 100, y: 100, w: 40, h: 14 }], W, H);
    expect(p).toMatchObject({ x: 105, y: 100 - 4 - 14 + 3 });
  });
  it('два близькі міста — обидва підписи без накладання, перший на своєму місці', () => {
    const r = placeLabels([{ x: 200, y: 200, w: 50, h: 14 }, { x: 190, y: 202, w: 60, h: 14 }], W, H);
    expect(r[0]).toMatchObject({ x: 205 });
    expect(r[1]).not.toBeNull();
    expect(overlap(r[0] as Box, r[1] as Box)).toBe(false);
  });
  it('усі 16 міст на 400 px: підписи не перетинаються між собою й з точками інших міст; приховано не більше двох', () => {
    const { project } = makeProjection(W, H, FULL_VIEW);
    const items = cities.map((c) => { const [x, y] = project(c.lat, c.lon); return { x, y, w: c.name.length * CHAR, h: 14 }; });
    const r = placeLabels(items, W, H);
    const shown = r.filter((b): b is Placed => b != null);
    expect(shown.length).toBeGreaterThanOrEqual(cities.length - 2);
    expect(r[0]).not.toBeNull(); // Київ — завжди
    for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) expect(overlap(shown[i], shown[j]), `${i}/${j}`).toBe(false);
    r.forEach((b, i) => {
      if (!b) return;
      items.forEach((o, j) => { if (j !== i) expect(overlap(b, { x: o.x - 2, y: o.y - 2, w: 4, h: 4 }), `${cities[i].name} / точка ${cities[j].name}`).toBe(false); });
    });
  });
  it('маркер обраної точки — перешкода: підпис міста під ним переїжджає', () => {
    const marker: Box = { x: 100 - 18, y: 100 - 18, w: 36, h: 36 };
    const [p] = placeLabels([{ x: 100, y: 100, w: 40, h: 14 }], W, H, [marker]);
    expect(p).not.toBeNull();
    expect(overlap(p as Box, marker)).toBe(false);
  });
});

// Issue #167 AC3: обласні центри — більший шрифт, Київ — найбільший; на 400 px підписи все одно не накладаються.
describe('labelStyle', () => {
  it('Київ — найбільший шрифт, решта обласних центрів — більші за колишні 12 px', () => {
    const kyiv = labelStyle('Київ'), lviv = labelStyle('Львів');
    expect(kyiv.size).toBeGreaterThan(lviv.size);
    expect(lviv.size).toBeGreaterThan(12);
    expect(kyiv.font).toContain(`${kyiv.size}px`);
    expect(kyiv.h).toBeGreaterThan(kyiv.size);
  });
  it('усі 16 міст більшим шрифтом на 400 px: без накладань, Київ показано, приховано не більше двох', () => {
    const { project } = makeProjection(W, H, FULL_VIEW);
    const items = cities.map((c) => {
      const st = labelStyle(c.name), [x, y] = project(c.lat, c.lon);
      return { x, y, w: c.name.length * st.size * 0.6, h: st.h };
    });
    const r = placeLabels(items, W, H);
    const shown = r.filter((b): b is Placed => b != null);
    expect(r[0]).not.toBeNull();
    expect(shown.length).toBeGreaterThanOrEqual(cities.length - 2);
    for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) expect(overlap(shown[i], shown[j]), `${i}/${j}`).toBe(false);
  });
});

// #199: Given виміряні рамки / When жадібне розміщення / Then без перетинів.
describe('issue #199', () => {
  it('маркер із запасом 6 px: підпис зсунуто або сховано за максимальним колом пульсації', () => {
    const marker = { x: 100 - 38, y: 100 - 38, w: 76, h: 76 };
    const [p] = placeLabels([{ x: 100, y: 100, w: 40, h: 18 }], W, H, [marker]);
    expect(p === null || !overlap(p, marker)).toBe(true);
  });
  it('на дрібному масштабі першим розміщується вищий пріоритет, індекси результату збережено', () => {
    const r = placeLabels([
      { x: 20, y: 20, w: 60, h: 24, priority: 9 },
      { x: 20, y: 20, w: 60, h: 24, priority: 0 },
    ], 90, 50);
    expect(r[1]).not.toBeNull();
    expect(r[0]).toBeNull();
  });
  it('чистий core: задані рамки на 390 px, довільний порядок і маркер на місті → без перетинів', () => {
    const items = Array.from({ length: 30 }, (_, i) => ({ x: 30 + (i % 6) * 60, y: 30 + Math.floor(i / 6) * 25, w: 65, h: 20, priority: 30 - i }));
    const marker = { x: 52, y: 47, w: 76, h: 76 };
    const placed = placeLabels(items, 390, 210, [marker]).filter((p): p is Placed => p !== null);
    expect(placed.length).toBeGreaterThan(0);
    expect(placed.length).toBeLessThan(items.length);
    for (const [i, p] of placed.entries()) {
      expect(overlap(p, marker)).toBe(false);
      for (const other of placed.slice(i + 1)) expect(overlap(p, other)).toBe(false);
    }
  });
});

it('#199: резерв маркера — статичне кільце (12 px) і ще 6 px', () => {
  expect(markerBounds(100, 100)).toEqual({ x: 82, y: 82, w: 36, h: 36 });
});

it('маркер на Києві (старт): підпис «Київ» не зникає, а відходить убік', () => {
  const [p] = placeLabels([{ x: 200, y: 200, w: 40, h: 22 }], 400, 464, [markerBounds(200, 200)]);
  expect(p).not.toBeNull();
});

it('#199: measureText враховує виноси гліфів за advance width і базову лінію', () => {
  const measureText = () => ({ width: 40, actualBoundingBoxLeft: 2, actualBoundingBoxRight: 43, actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 5 });
  const measured = measureLabel({ measureText }, 'Kyiv', 18);
  expect(measured).toEqual({ w: 45, h: 20, ascent: 15, textLeft: 2 });
  const [p] = placeLabels([{ x: 100, y: 100, ...measured }], W, H);
  expect(p!.tx - 2).toBe(p!.x);
  expect(p!.by - 15).toBe(p!.y);
});

it('#199: mock-пріоритет тримає Київ першим незалежно від порядку даних', () => {
  expect(cityPriority('Київ', 15)).toBeLessThan(cityPriority('Львів', 0));
});

it('#199: однаковий пріоритет стабільний, вхідні рамки не змінюються', () => {
  const items = [{ x: 20, y: 20, w: 60, h: 24, priority: 0 }, { x: 20, y: 20, w: 60, h: 24, priority: 0 }];
  const original = structuredClone(items);
  const r = placeLabels(items, 90, 50);
  expect(r[0]).not.toBeNull();
  expect(r[1]).toBeNull();
  expect(items).toEqual(original);
});

it('#199: Canvas без розширених метрик використовує висоту стилю', () => {
  expect(measureLabel({ measureText: () => ({ width: 40 }) }, 'Київ', 18)).toEqual({ w: 40, h: 18, ascent: 15, textLeft: 0 });
});
