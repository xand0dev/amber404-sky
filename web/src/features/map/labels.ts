// #199: Canvas-вимірювання — тут; чисте розміщення — у core, без DOM.
export { placeLabels, markerBounds, cityPriority, type Box, type Placed, type LabelItem } from '../../core/labels';

/** Фактичні межі гліфів: advance width не враховує лівий/правий винос.
 *  Висота зі стилю — запасний варіант для Canvas без розширених TextMetrics. */
export function measureLabel(ctx: { measureText: (text: string) => Pick<TextMetrics, 'width'> & Partial<TextMetrics> }, text: string, fallbackH: number) {
  const m = ctx.measureText(text);
  const textLeft = Math.max(0, m.actualBoundingBoxLeft ?? 0);
  const w = textLeft + Math.max(m.width, m.actualBoundingBoxRight ?? 0);
  const ascent = m.actualBoundingBoxAscent ?? fallbackH - 3;
  const descent = m.actualBoundingBoxDescent ?? 3;
  return { w, h: ascent + descent, ascent, textLeft };
}

/** Столиця — найбільший підпис (issue #167). */
const CAPITAL = 'Київ';

/** Шрифт підпису міста: усі 16 міст cities.json — обласні центри (і Сімферополь), Київ — найбільший.
 *  Розміри — з токенів #88: --fs-l (16 px) для Києва, --fs-m (14 px) для решти; h — висота рамки для placeLabels. */
export function labelStyle(name: string): { size: number; font: string; h: number } {
  const size = name === CAPITAL ? 16 : 14;
  return { size, font: `${name === CAPITAL ? 700 : 600} ${size}px system-ui`, h: size + 2 };
}
