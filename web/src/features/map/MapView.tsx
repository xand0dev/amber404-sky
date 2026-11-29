// F3 (Іван): карта — плавне поле шару, кордони, міста, частинки вітру (reduced motion → стрілки), вибір точки, легенда.
// Issue #161: «Де я» — позиція з GPS лише в пам'яті сторінки (Locate).
// Issue #100: підкладка (рельєф / супутник) під полем, поле — з повзунком прозорості; ріки й озера — над полем, під частинками.
// Issue #167: віньєтка поза Україною, кордон з ореолом, більші підписи з м'якою тінню, пульсуюче кільце обраної точки.
// Issue #197: на «Рельєфі» — тінь тлом теми під полем у кордоні, щоб поле в Україні не «вибілювалось».
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../app/state';
import { useView } from '../../app/view/view';
import { useT } from '../../app/lang';
import { useTheme } from '../../app/theme';
import { cityName } from './translit';
import { makeProjection } from '../../core';
import { Legend } from '../layers/Legend';
import { drawWindArrows } from './arrows';
import { fieldPixels, nodeStep } from './field';
import { cityPriority, labelStyle, markerBounds, measureLabel, placeLabels } from './labels';
import { drawNodata, nodataCells } from './nodata';
import { SnapButton } from './SnapButton';
import { Locate } from './Locate';
import { WindParticles } from './WindParticles';
import { HoverTip, type HoverPos } from './HoverTip';
import { useReducedMotion } from './useReducedMotion';
import { Basemap } from './Basemap';
import { drawWater, fieldAlpha, IMAGE_BASES, ONLINE, type WaterLine } from './basemaps';
import { loadWater, useBasemap } from './basemapStore';
import { dataBox, drawUkraineBorder, drawUnderShade, drawVignette, shadeAlpha, ukraineRings } from './vignette';
import './pulse.css';
import { canvasDpr } from '../../ui/dpr';

/** Поле рахуємо в сітці кожні FIELD_PX css-пікселів і згладжуємо при масштабуванні (≤ 300 мс, F3-AC2). */
const FIELD_PX = 3;
/** Issue #208: пауза після жесту, після якої — повний кадр. */
const SETTLE_MS = 160;
type MapCanvas = HTMLCanvasElement & { unproject?: (x: number, y: number) => [number, number] };

export function MapView() {
  const { data, s, set } = useApp();
  const { lang } = useT();
  // Кольори карти — з палітри теми: уночі (#36, #89) лише червоні, щоб не збивати нічний зір.
  const { night, colors } = useTheme();
  const ref = useRef<MapCanvas>(null);
  const pulse = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { view } = useView();
  const [hover, setHover] = useState<HoverPos | null>(null);
  const prefs = useBasemap();
  const alpha = fieldAlpha(prefs), clear = IMAGE_BASES.has(prefs.base);
  const [water, setWater] = useState<WaterLine[]>([]);
  useEffect(() => { let alive = true; void loadWater().then((w) => { if (alive) setWater(w); }); return () => { alive = false; }; }, []);

  // Issue #208: поки вигляд змінюється (щипок, панорама, «+/−»), малюємо полегшено — поле вдвічі грубше, без води й тіней
  // підписів; через SETTLE_MS після останньої зміни — один повний кадр. На телефоні це різниця між лагом і 60 fps.
  const holes = useMemo(() => nodataCells(data, s), [data, s]); // #208: не на кожен кадр жесту
  const moving = useRef(false);
  const firstView = useRef(true);
  const [settled, setSettled] = useState(0);
  useEffect(() => {
    if (firstView.current) { firstView.current = false; return; }
    moving.current = true;
    const t = setTimeout(() => { moving.current = false; setSettled((n) => n + 1); }, SETTLE_MS);
    return () => clearTimeout(t);
  }, [view]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = canvasDpr();
    const W = cv.clientWidth, H = cv.clientHeight;
    // #208: canvas перевиділяємо лише при зміні розміру; інакше — скинути матрицю й очистити (дешевше).
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const { project: px, unproject } = makeProjection(W, H, view);
    cv.unproject = unproject;

    // Над рельєфом і супутником тло прозоре — підкладку видно (canvas.basemap під картою).
    if (!clear) { ctx.fillStyle = colors.base; ctx.fillRect(0, 0, W, H); }
    const ukr = ukraineRings(data.borders), box = dataBox(data.meta.grid);
    // Світлий рельєф під полем у кордоні притінюємо (#197) — інакше поле над ним бліде; поверх поля світлого нічого.
    drawUnderShade(ctx, ukr, box, px, colors.base, shadeAlpha(prefs.base, alpha));
    // Плавне поле: значення в кожній точці з core (білінійно), далі згладжене масштабування.
    const lite = moving.current, fpx = lite ? FIELD_PX * 2 : FIELD_PX;
    const fw = Math.max(1, Math.ceil(W / fpx)), fh = Math.max(1, Math.ceil(H / fpx));
    const off = document.createElement('canvas');
    off.width = fw; off.height = fh;
    const octx = off.getContext('2d');
    if (octx) {
      const fu = (x: number, y: number) => unproject(x * fpx, y * fpx);
      octx.putImageData(new ImageData(fieldPixels(data, s, fw, fh, fu, nodeStep(fu), night), fw, fh), 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = alpha;
      ctx.drawImage(off, 0, 0, fw * fpx, fh * fpx);
      ctx.globalAlpha = 1;
    }
    // Фокус на Україні (#167): поза кордоном і рамкою даних — затемнення тлом теми (уночі чорне).
    drawVignette(ctx, ukr, box, px, W, H, colors.base);
    // Місця без даних (#140) — штрихування поверх поля, щоб прогалину не плутали з «поле не домалювалось».
    drawNodata(ctx, holes, data.meta.grid.step, px, colors.ink, W, H);
    ctx.globalAlpha = night ? 0.6 : 1;
    // На онлайн-тайлах вода вже є й точніша — грубі лінії Natural Earth лише заважали б.
    if (!lite && !ONLINE.has(prefs.base)) drawWater(ctx, water, px, night ? colors.ink : undefined);
    ctx.globalAlpha = 1;

    for (const f of data.borders.features) {
      if (f.iso === 'UKR') continue;
      ctx.strokeStyle = colors.ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.8;
      for (const ring of f.rings) { ctx.beginPath(); ring.forEach(([lo, la], i) => { const [x, y] = px(la, lo); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    drawUkraineBorder(ctx, ukr, px, colors.ink);
    // prefers-reduced-motion (§7.10): замість частинок — статичні стрілки вітру обраної висоти.
    if (reduce) drawWindArrows(ctx, data, s, px, night ? colors.ink : undefined);
    // Підписи міст (#167): обласні центри більшим шрифтом, Київ — найбільшим; м'яка тінь тлом теми замість обводки,
    // щоб читались на будь-якому кольорі поля; без накладань (#89, labels.ts).
    const names = data.cities.map((c) => cityName(c, lang));
    const styles = data.cities.map((c) => labelStyle(c.name));
    const pts = data.cities.map((c) => px(c.lat, c.lon));
    const [mx, my] = px(s.lat, s.lon); // максимальне коло пульсації + запас 6 px (#199)
    const spots = placeLabels(pts.map(([x, y], i) => { ctx.font = styles[i].font; return { x, y, ...measureLabel(ctx, names[i], styles[i].h), priority: cityPriority(data.cities[i].name, i) }; }),
      W, H, [markerBounds(mx, my)]);
    ctx.fillStyle = colors.ink;
    for (const [x, y] of pts) ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.save();
    if (!lite) { ctx.shadowColor = colors.base; ctx.shadowBlur = 4; }
    spots.forEach((sp, i) => {
      if (!sp) return;
      ctx.font = styles[i].font;
      // Два проходи — тінь щільніша під літерами, але без різкого контуру.
      ctx.fillText(names[i], sp.tx, sp.by);
      if (!lite) ctx.fillText(names[i], sp.tx, sp.by);
    });
    ctx.restore();
    // Маркер обраної точки (#167): бурштинове кільце з центром — статична частина (вона ж на знімку 📷);
    // пульсацію малює окремий шар .pulse (CSS), reduced-motion — без неї.
    const mark = night ? colors.ink : colors.cau;
    ctx.save();
    ctx.strokeStyle = colors.base; ctx.lineWidth = 4; ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.arc(mx, my, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1; ctx.strokeStyle = mark; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(mx, my, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = mark; ctx.beginPath(); ctx.arc(mx, my, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (pulse.current) pulse.current.style.transform = `translate(${mx}px, ${my}px)`;
  }, [data, s, reduce, view, lang, alpha, clear, water, night, colors, prefs.base, settled, holes]);

  return (
    <>
      <Basemap />
      <canvas ref={ref} className="map" aria-label={lang === 'en' ? 'Map: tap to pick a point' : 'Карта: торкніться, щоб обрати точку'}
        onClick={(e) => {
          const cv = e.currentTarget as MapCanvas;
          const r = cv.getBoundingClientRect();
          const [lat, lon] = cv.unproject?.(e.clientX - r.left, e.clientY - r.top) ?? [s.lat, s.lon];
          if (lat >= 44 && lat <= 52.5 && lon >= 22 && lon <= 40.5) set({ lat, lon });
        }}
        onPointerMove={(e) => {
          // F3-AC6: підказка лише для миші/пера; на дотик тап обирає точку.
          if (e.pointerType === 'touch') { setHover(null); return; }
          const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
          const [lat, lon] = makeProjection(r.width, r.height, view).unproject(x, y);
          setHover({ x, y, lat, lon, W: r.width, H: r.height });
        }}
        onPointerLeave={() => setHover(null)} />
      {!reduce && <WindParticles />}
      <div className="pulsebox" aria-hidden="true"><div ref={pulse} className="pulse" aria-hidden="true"><span className="pulse-ring" /></div></div>
      <Legend />
      <Locate />
      <SnapButton reduce={reduce} />
      {hover && <HoverTip at={hover} />}
    </>
  );
}
