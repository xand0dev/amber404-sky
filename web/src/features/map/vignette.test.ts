// Issue #167 AC2: фокус на Україні — усе поза кордоном (і поза рамкою даних) затемнене, кордон України з ореолом.
import { describe, expect, it } from 'vitest';
import borders from '../../../public/data/static/borders.json';
import { DAY_PALETTE } from '../../core';
import { layerRGBA } from '../layers/colors';
import { DEFAULT_PREFS, fieldAlpha } from './basemaps';
import { dataBox, dimmed, drawUnderShade, inRings, shadeAlpha, ukraineRings, VIGNETTE_ALPHA } from './vignette';

const rings = ukraineRings(borders);
const grid = { lat0: 52.5, lon0: 22, step: 0.5, nr: 18, nc: 38 };
const box = dataBox(grid);

describe('Given віньєтка по кордону України (evenodd)', () => {
  it('кільця беруться лише з UKR (разом із Кримом)', () => {
    expect(rings.length).toBe(borders.features.find((f) => f.iso === 'UKR')!.rings.length);
    expect(ukraineRings({ features: [{ iso: 'POL', rings: [[[0, 0], [1, 0], [1, 1]]] }] })).toEqual([]);
  });
  it('рамка даних — із сітки meta.grid', () => {
    expect(box).toEqual({ lat0: 52.5, lat1: 44, lon0: 22, lon1: 40.5 });
  });
  it('точки в Україні (Київ, Львів, Харків, Одеса, Сімферополь) — без затемнення', () => {
    for (const [lat, lon] of [[50.45, 30.52], [49.84, 24.03], [49.99, 36.23], [46.48, 30.72], [44.95, 34.1]]) {
      expect(inRings(lat, lon, rings), `${lat},${lon}`).toBe(true);
      expect(dimmed(lat, lon, rings, box), `${lat},${lon}`).toBe(false);
    }
  });
  it('точка в Польщі (Люблін) — затемнена; Молдова, Білорусь, Росія, Румунія — теж', () => {
    for (const [lat, lon] of [[51.25, 22.57], [47.0, 28.86], [52.1, 27.0], [50.6, 39.5], [45.5, 24.0]]) {
      expect(dimmed(lat, lon, rings, box), `${lat},${lon}`).toBe(true);
    }
  });
  it('поза рамкою даних — затемнено навіть усередині кілець', () => {
    const sq = [[[20, 40], [45, 40], [45, 55], [20, 55], [20, 40]]];
    expect(dimmed(48, 30, sq, box)).toBe(false);
    expect(dimmed(53, 30, sq, box)).toBe(true);
    expect(dimmed(48, 41, sq, box)).toBe(true);
  });
  it('evenodd: дірка всередині кільця — затемнена', () => {
    const holed = [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]]];
    expect(inRings(2, 2, holed)).toBe(true);
    expect(inRings(5, 5, holed)).toBe(false);
  });
});

// Issue #197: на «Рельєфі» (світло-сіра тінь, ≈ 170–190 з 255 у relief.png) напівпрозоре поле в Україні «вибілювалось»,
// а поза нею віньєтка лише темнила — і там колір здавався насиченішим. Модель шарів canvas: рельєф → тінь → поле → віньєтка.
type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const over = (a: number, top: RGB, bot: RGB): RGB => top.map((c, k) => a * c + (1 - a) * bot[k]) as RGB;
/** HSL S — та сама формула, що в e2e/vivid.spec.ts. */
const sat = (c: RGB) => {
  const mx = Math.max(...c) / 255, mn = Math.min(...c) / 255, l = (mx + mn) / 2;
  return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
};

describe('Given Рельєф за замовчуванням і шар «Вітер» (#197)', () => {
  const base = hex(DAY_PALETTE.base), A = fieldAlpha(DEFAULT_PREFS), d = shadeAlpha('relief', A);
  it('AC1: для кожного кольору шкали вітру 0…26 м/с насиченість у кордоні ≥ ніж поза ним', () => {
    for (const R of [170, 180, 190]) for (let v = 0; v <= 26; v += 0.5) {
      const [r, g, b, a8] = layerRGBA('wind', v), F: RGB = [r, g, b], a = (a8 / 255) * A, relief: RGB = [R, R, R];
      const inside = over(a, F, over(d, base, relief));
      const outside = over(VIGNETTE_ALPHA, base, over(a, F, relief));
      expect(sat(inside), `${v} м/с, рельєф ${R}`).toBeGreaterThanOrEqual(sat(outside));
    }
  });
  it('AC1: у кордоні поле не світліше за підкладку — тінь темна (тло теми), а не світла', () => {
    const lum = (c: RGB) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
    expect(lum(over(d, base, [180, 180, 180]))).toBeLessThan(180);
  });
  it('AC3: тінь іде за повзунком — 100 % прозорості погоди → рельєф як був; інші підкладки — без тіні', () => {
    expect(shadeAlpha('relief', 0)).toBe(0);
    expect(shadeAlpha('relief', 0.3)).toBeLessThan(shadeAlpha('relief', 0.6));
    expect(d).toBeGreaterThan(0);
    expect(d).toBeLessThan(1); // рельєф під полем лишається видно
    for (const b of ['none', 'satellite', 'satlive', 'streets', 'own'] as const) expect(shadeAlpha(b, A)).toBe(0);
  });
});

/** Мінімальний 2D-контекст: записує виклики. */
function fakeCtx() {
  const calls: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (t, k: string) => k in t ? t[k] : (...a: unknown[]) => { calls.push(`${k}(${a.map(String).join(',')})`); },
    set: (t, k: string, v) => { t[k] = v; calls.push(`${k}=${v}`); return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

describe('Given тінь під полем (drawUnderShade)', () => {
  const sq = [[[24, 46], [38, 46], [38, 51], [24, 51], [24, 46]]];
  const proj = (la: number, lo: number): [number, number] => [lo * 10, -la * 10];
  it('AC2: заливка лише всередині кордону ∩ рамки даних, кольором тла теми, з альфою тіні', () => {
    const { ctx, calls } = fakeCtx();
    drawUnderShade(ctx, sq, box, proj, '#1c2117', 0.6);
    expect(calls).toContain('fillStyle=#1c2117');
    expect(calls).toContain('globalAlpha=0.6');
    expect(calls.filter((c) => c.startsWith('clip')).length).toBe(2); // кордон і рамка даних
    expect(calls.some((c) => c.startsWith('fillRect('))).toBe(true);
    expect(calls.at(-1)).toBe('restore()');
  });
  it('без кілець або з нульовою альфою — нічого не малює', () => {
    for (const [r, a] of [[[], 0.6], [sq, 0]] as const) {
      const { ctx, calls } = fakeCtx();
      drawUnderShade(ctx, r as number[][][], box, proj, '#000', a);
      expect(calls).toEqual([]);
    }
  });
});
