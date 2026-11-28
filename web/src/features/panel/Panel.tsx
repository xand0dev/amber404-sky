// F4 (Оля): панель точки (F4-AC1) — місто або координати, вітер на висоті, пориви, хмари, вердикт з причинами, вікно;
// #171: вгорі — вердикт-герой, під ним чипи причин і графік вітру на 12 год;
// далі зона польоту (§7.5b), таблиця «висоти × години» (F4-AC2), збережене й звіт (F4-AC4), маршрут (F4-AC3), свій дрон (F4-AC6).
import { useMemo, useState, type ReactNode } from 'react';
import { useApp } from '../../app/state';
import { useVerdicts } from '../../app/useVerdict';
import { useT, windowLabel } from '../../app/lang';
import { humanWindow, useNow } from '../../app/when';
import { profileName, t as coreT, weatherAt, type Lang, type Verdict, type Weather } from '../../core';
import type { DroneProfile } from '../../contracts';
import { Route } from '../route/Route';
import { arrowDeg, coordText, dayHM, nearestCity, placeText } from './place';
import { Zone } from './Zone';
import { HeightTable } from './HeightTable';
import { Saved } from './Saved';
import { OwnDrone } from './OwnDrone';
import type { SavedWx } from './savedStore';
import { pt } from './strings';
import { TerrainView, useRelief } from './Terrain';
import { WindProfile } from './WindProfile';
import { Climate } from './Climate';
import { WeatherHours } from './WeatherHours';
import { cellRange, terrainAt } from './relief';
import { ChipsView } from './Chips';
import { WindSparkView } from './WindSpark';
import { sparkModel } from './spark';
import './panel.css';

const n = (x: number | null, d = 1) => (x == null ? '—' : x.toFixed(d));
const URL_RE = /(https?:\/\/[^\s;,]+)/g;

/** Джерело лімітів: посилання стають клікабельними, «assumption» — з поясненням (§7.9). */
export function SourceText({ src, lang }: { src: string; lang: Lang }) {
  if (src.trim() === 'assumption') return <>{pt('src.assumption', lang)}</>;
  const parts = src.split(URL_RE);
  return <>{parts.map((p, i) => (i % 2 ? <a key={i} href={p} target="_blank" rel="noreferrer noopener">{p.replace(/^https?:\/\/(www\.)?/, '')}</a> : p))}</>;
}

export interface PointViewProps {
  city: { name: string; km: number } | null; lat: number; lon: number; altM: number;
  wx: Weather; verdict: Verdict; windowText: string; prof: DroneProfile; lang: Lang;
  /** Графік вітру на 12 год (#171 AC3) — під чипами. */
  spark?: ReactNode;
}

export function PointView({ city, lat, lon, altM, wx, verdict, windowText, prof, lang, spark }: PointViewProps) {
  const L = (k: Parameters<typeof pt>[0], p?: Record<string, string | number>) => pt(k, lang, p);
  const ms = <small>{L('unit.ms')}</small>;
  const why = verdict.reasons[0] ?? '';
  return (
    <div className="point">
      {/* #171 AC1: вердикт-герой — колір рівня, велике слово, місце й один рядок «чому» (перша причина з useVerdicts). */}
      <div className={`hero lv-${verdict.level}`}>
        <span className="word" data-testid="point-level">{coreT(`lv.${verdict.level}`, lang)}</span>
        <h2>{city ? city.name : coordText(lat, lon)}</h2>
        <p className="hwhy" data-testid="hero-why" title={why}>{why}</p>
      </div>
      {/* #151: вердикт людською мовою одразу під заголовком і «Що це?» — оператор не зрозумів GO / CAUTION / NO-GO. */}
      <p className={`vexp lv-b-${verdict.level}`} data-testid="verdict-explain">{L(`v.${verdict.level}`, { drone: profileName(prof, lang), alt: altM })}</p>
      {/* #202: «Найближче вікно» — одразу під вердиктом, щоб на 1280×800 і телефоні його було видно без прокрутки. */}
      <p className="win"><span>{L('window')}</span> {windowText}</p>
      <details className="pdetails vwhat">
        <summary>{L('v.what')}</summary>
        <p className="pnote" data-testid="verdict-how">{L('v.how')}</p>
      </details>
      <p className="coord">{coordText(lat, lon)} · {city ? L('place.near', { km: city.km.toFixed(0) }) : L('place.coord')} · {altM} {L('unit.m')}</p>
      {/* #171 AC2–3: причини чипами (найгірша перша) і вітер на 12 год. */}
      <ChipsView wx={wx} prof={prof} altM={altM} lang={lang} />
      {spark}
      <dl className="vals">
        <div><dt>{L('wind')}</dt><dd>
          {wx.ws != null && wx.dir != null && (
            <span className="arrow" data-testid="wind-arrow" aria-hidden="true" style={{ transform: `rotate(${arrowDeg(wx.dir)}deg)` }}>↑</span>
          )}
          {n(wx.ws)} {ms}{wx.dir != null && <small> · {L('wind.from', { dir: wx.dir.toFixed(0) })}</small>}
        </dd></div>
        <div><dt>{L('gust')}</dt><dd>{n(wx.g)} {ms}</dd></div>
        <div><dt>{L('cloud')}</dt><dd>{n(wx.cb, 0)} <small>{L('unit.m')}</small></dd></div>
        <div><dt>{L('temp')}</dt><dd>{n(wx.t)} <small>°C</small></dd></div>
        <div><dt>{L('kp')}</dt><dd>{n(wx.kp)}</dd></div>
        <div><dt>{L('galileo')}</dt><dd>{wx.galVisible ?? '—'} <small>· PDOP {n(wx.galPdop)}</small></dd></div>
      </dl>
      {/* Issue #87 AC2: ліміти й джерело лімітів (assumption) — у «Деталі». */}
      <details className="pdetails">
        <summary>{L('details')}</summary>
        <p className="limits">
          {L('limits', { w: prof.windMs, g: prof.gustMs, t: prof.tMinC, p: prof.precipMmH, b0: prof.bandM[0], b1: prof.bandM[1] })}
          {' · '}{L('src')}: <SourceText src={prof.source} lang={lang} />
        </p>
      </details>
    </div>
  );
}

export function Panel() {
  const { data, s, set } = useApp();
  const { wx, now, window, prof, series } = useVerdicts();
  // #201: на телефоні (≤ 600 px) панель — нижній лист поверх карти: згорнутий (вердикт і вікно), розгорнутий, закритий.
  // На ширших екранах атрибут ігнорує CSS — колонка праворуч, як була.
  // «Закрито» пам'ятаємо разом із точкою: нова точка — лист знову видно (без ефекту, стан виводиться з рендеру).
  const here = `${s.lat},${s.lon}`;
  const [mode, setMode] = useState<'peek' | 'full'>('peek');
  const [closedAt, setClosedAt] = useState<string | null>(null);
  const sheet: Sheet = closedAt === here ? 'closed' : mode;
  const setSheet = (v: Sheet) => { if (v === 'closed') setClosedAt(here); else { setClosedAt(null); setMode(v); } };
  const { lang } = useT();
  const nowMs = useNow();
  const relief = useRelief();
  const city = nearestCity(data.cities, s.lat, s.lon, lang);
  const last = data.meta.times[data.meta.times.length - 1];
  // У звіті — абсолютний час (#87 AC4 «зараз» лише на екрані: збережений звіт читають пізніше).
  const win = windowLabel(window, last, lang);
  const time = data.meta.times[s.hour] ?? '';
  const terrain = terrainAt(relief, s.lat, s.lon);
  const reliefRange = cellRange(relief, data.meta.grid, s.lat, s.lon);
  // #171 AC3: вітер на обраній висоті по годинах і рівні вердикту — для графіка на 12 год.
  const spark = useMemo(() => {
    const src = { meta: data.meta, profile: data.profile, kp: data.kp, galileo: data.galileo };
    const ws = data.meta.times.map((_, h) => weatherAt(src, s.lat, s.lon, s.altM, h).ws);
    return sparkModel(ws, series.map((v) => v.level), prof.windMs, s.hour);
  }, [data, s.lat, s.lon, s.altM, s.hour, series, prof.windMs]);
  // Знімок для «Зберегти погоду» / «Копіювати звіт» (F4-AC4): лише в браузері.
  const snapshot = (): SavedWx => ({
    id: `${s.lat.toFixed(3)},${s.lon.toFixed(3)},${s.altM},${time},${prof.id}`, savedAt: new Date().toISOString(),
    place: placeText(data.cities, s.lat, s.lon, lang), lat: s.lat, lon: s.lon, altM: s.altM, time, drone: profileName(prof, lang),
    ws: wx.ws, dir: wx.dir, g: wx.g, cb: wx.cb, t: wx.t, level: now.level, reasons: now.reasons, window: win,
    source: data.meta.sources.map((x) => x.name).join(', ') || data.profile.sources.join(', '),
    generatedAt: data.meta.generatedAt, mock: data.meta.mock, terrain, reliefRange,
  });
  return (
    <section className="panel" aria-label="Точка" data-sheet={sheet}
      onKeyDown={(e) => { if (e.key === 'Escape' && sheet !== 'closed') { e.stopPropagation(); setSheet('closed'); } }}>
      <SheetBar sheet={sheet} setSheet={setSheet} lang={lang} />
      {/* Дрон і висота — першими: на телефоні вибір дрона має бути на першому екрані (#143); герой — одразу під ними. */}
      <div className="row">
        <label>{pt('drone', lang)}
          <select value={s.droneId} onChange={(e) => { const p = data.profiles.find((x) => x.id === e.target.value); set({ droneId: e.target.value, altM: p?.defaultAltM ?? s.altM }); }}>
            {data.profiles.map((p) => <option key={p.id} value={p.id}>{profileName(p, lang)}</option>)}
          </select>
        </label>
        <label>{pt('alt', lang)}: <b>{s.altM} {pt('unit.m', lang)}</b>
          <input type="range" min={10} max={1000} step={10} value={s.altM} onChange={(e) => set({ altM: Number(e.target.value) })} />
        </label>
      </div>
      <PointView city={city} lat={s.lat} lon={s.lon} altM={s.altM} wx={wx} verdict={now} windowText={humanWindow(window, last, nowMs, lang)} prof={prof} lang={lang}
        spark={<WindSparkView model={spark} times={data.meta.times} hour={s.hour} limit={prof.windMs} altM={s.altM} lang={lang} />} />
      <TerrainView terrain={terrain} range={reliefRange} lang={lang} />
      <Saved current={snapshot} />
      <Zone prof={prof} hourLabel={time ? dayHM(time, lang) : '—'} />
      <WindProfile prof={prof} hourLabel={time ? dayHM(time, lang) : '—'} />
      <Climate prof={prof} timeIso={time} />
      <HeightTable prof={prof} />
      <WeatherHours prof={prof} />
      <Route />
      <OwnDrone base={prof} />
    </section>
  );
}

type Sheet = 'peek' | 'full' | 'closed';

/** #201: ручка нижнього листа (тап — розгорнути / згорнути, тягнути вгору / вниз) і «Закрити». Лише ≤ 600 px (CSS). */
function SheetBar({ sheet, setSheet, lang }: { sheet: Sheet; setSheet: (s: Sheet) => void; lang: Lang }) {
  const [y0, setY0] = useState<number | null>(null);
  const full = sheet === 'full';
  return (
    <div className="sheet-bar">
      <button type="button" className="sheet-handle" aria-expanded={full} aria-label={pt(full ? 'sheet.less' : 'sheet.more', lang)}
        onPointerDown={(e) => setY0(e.clientY)}
        onPointerUp={(e) => {
          const dy = y0 == null ? 0 : e.clientY - y0;
          setY0(null);
          if (dy < -30) setSheet('full');
          else if (dy > 30) setSheet(full ? 'peek' : 'closed');
          else setSheet(full ? 'peek' : 'full');
        }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSheet(full ? 'peek' : 'full'); } }}>
        <span className="grip" aria-hidden="true" />
      </button>
      <button type="button" className="sheet-close" aria-label={pt('sheet.close', lang)} onClick={() => setSheet('closed')}>
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
