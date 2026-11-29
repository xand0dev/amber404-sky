<div align="center">

# AMBER Sky

**Wind at every altitude and a GO / CAUTION / NO-GO verdict for your drone, hour by hour, over all of Ukraine.**

Built on Copernicus and Galileo · runs in any browser · works offline · no account

[![Live demo](https://img.shields.io/badge/live%20demo-xand0dev.github.io%2Famber404--sky-8cbf4f?style=for-the-badge)](https://xand0dev.github.io/amber404-sky/) [![Watch the 74-second video](https://img.shields.io/badge/video-74%20s-e0532f?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/DASMqpUohk4)

[![CI](https://github.com/xand0dev/amber404-sky/actions/workflows/ci.yml/badge.svg)](https://github.com/xand0dev/amber404-sky/actions/workflows/ci.yml)
[![Deploy](https://github.com/xand0dev/amber404-sky/actions/workflows/deploy.yml/badge.svg)](https://github.com/xand0dev/amber404-sky/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)
[![CASSINI Hackathon](https://img.shields.io/badge/12th%20CASSINI%20Hackathon-Challenge%202-e2a72e)](https://taikai.network/cassinihackathons/hackathons/space-for-peace-resilience)

<img src="docs/img/hero.gif" alt="AMBER Sky: animated wind over Ukraine, a tapped point gets a GO verdict, then the map zooms in" width="900">

</div>

---

## The problem

Every day in Ukraine, drone crews decide **whether to fly, at what altitude, and whether the battery will last the way back**. Rescuers inspect damage and search for people, deminers survey fields, farmers spray crops.

Wind that is calm at 10 m can ground a heavy multicopter at 120 m. Today crews piece the answer together from several tools: one shows a weather map without a verdict, another gives a verdict for a single point without a map, often on one subscription shared by five people.

AMBER Sky puts both on one screen: **a live wind map of the whole country, at the altitude you fly, with a verdict for your drone.** The requirements come from a call with an experienced drone operator on 26 November 2026.

## What it does

| | |
|---|---|
| **Wind by altitude, 10 – 1000 m.** Particles flow with the wind at the chosen height; colour shows speed. Layers: wind, *Can fly*, gusts, cloud base, icing, temperature, visibility. | <img src="docs/img/canfly.png" alt="Can fly layer: the country coloured GO / CAUTION / NO-GO for FPV 7 inch at 70 m" width="420"> |
| **A verdict for any point.** Tap the map: GO / CAUTION / NO-GO for the chosen drone and altitude, the reasons in plain words, and the next flight window. | <img src="docs/img/desktop.png" alt="Desktop: map, point panel with verdict, reason chips and 12-hour wind chart" width="420"> |
| **Phone first.** Installable PWA, works offline with the forecast age always visible, red-on-black night mode, Ukrainian and English. | <img src="docs/img/phone.png" alt="Phone layout" width="200"> <img src="docs/img/night.png" alt="Night mode" width="210"> |

**Also in the app**

- **48-hour timeline** with play and scrubbing: watch a front pass and see when the window opens; day and night shading.
- **Seven drone classes** (FPV 7″ and 10″, recon quadcopter, heavy multicopter, electric and fuel fixed wing, agro drone) plus **“my drone”**: mass, payload, battery or fuel. Flight time accounts for cold and payload, with a 20 % reserve.
- **Flight range:** the area a drone can reach *and return from* in the current wind. **Route A → B:** headwind and crosswind profile, time there and back, best altitude.
- **Point panel:** wind profile with the drone's working band and wind shear, hour × altitude table, terrain height with a mountain warning, Galileo satellites and PDOP, ERA5 flyable-hours climate.
- **Basemaps:** offline relief and satellite; optional online OpenStreetMap streets and Sentinel-2 10 m, only by explicit choice.
- **My location**, map snapshot with a data stamp, drawing on the map, weather report to copy, **▶ Demo** tour.

## How the verdict works

| Verdict | When |
|---|---|
| **NO-GO** | Wind or gusts above the drone limit · the drone would be inside cloud · temperature below its minimum · precipitation above its limit · icing conditions |
| **CAUTION** | Close to any limit · visibility under 1 km · Kp ≥ 5 · weak Galileo geometry (fewer than 6 satellites or PDOP above 4) |
| **GO** | Everything within the profile, shown as **“within profile limits”**, never as “safe” |
| **NO DATA** | Missing data is shown as missing, **never as GO** |

Drone limits and the icing rule are marked `assumption` in the app until verified with manufacturers and crews.

## EU space data

| Dataset | What it gives the crew |
|---|---|
| **Galileo** | Orbits from CelesTrak propagated with SGP4 every hour for 16 regional centres: satellites above 10° and Galileo-only PDOP. Weak geometry lowers the verdict to CAUTION, which matters in GNSS-degraded areas. |
| **Copernicus ERA5** | Hourly reanalysis for 2025: the share of flyable hours per month for each drone class, the long-term statistics forecast apps don't have. |
| **Copernicus DEM GLO-90** | Terrain under every point and the offline relief basemap; flight altitudes are above ground. |
| **Copernicus Sentinel-2** | Sentinel-2 cloudless mosaic (EOX) as the offline satellite basemap and the optional online 10 m layer. |

## Architecture

```mermaid
flowchart LR
  subgraph Sources
    OM[Open-Meteo<br/>48 h forecast]
    ERA[Copernicus ERA5]
    GAL[Galileo orbits<br/>CelesTrak]
    KP[NOAA Kp]
    DEM[Copernicus DEM<br/>Sentinel-2]
  end
  subgraph Actions["GitHub Actions · every 3 h"]
    PY[Python pipeline<br/>collect · interpolate · validate]
  end
  subgraph Pages["GitHub Pages · static"]
    JSON[(JSON validated<br/>by contracts/)]
    WEB[React + TypeScript PWA<br/>Canvas 2D + SVG]
  end
  OM & ERA & GAL & KP & DEM --> PY --> JSON --> WEB
```

- **Pipeline** (`pipeline/`, Python 3.12, uv): a 0.5° grid over Ukraine (684 points), wind (u, v) interpolated to 16 altitudes, Galileo visibility and PDOP, Kp, ERA5 climate. Every file is validated against the JSON schemas in `contracts/`.
- **Web** (`web/`, React, TypeScript, Vite): verdict, flight range, route and energy logic live in `web/src/core/`, pure TypeScript with no DOM. Canvas renders fields and particles; SVG renders borders and labels.
- **No backend, no API keys in the browser.** Everyone downloads the same files.

## Privacy & OPSEC

- Saved points, routes, drawings, custom drones and imported maps **stay in the browser**. Nothing is uploaded.
- GPS position (**My location**) stays in page memory: never sent, logged, put in a URL or stored.
- Online basemaps are the one exception: the map provider sees which area you view. The app warns about it, and the choice is not saved, so a reload returns to offline maps.
- Scope is **weather and flight readiness only**: no targets, guidance, front line or tracking. Borders use the Natural Earth Ukraine point of view (Crimea is Ukraine).

## Run locally

Requires Git, Make, Python 3.12+ with [uv](https://docs.astral.sh/uv/), and Node.js 22.

```bash
git clone https://github.com/xand0dev/amber404-sky.git && cd amber404-sky
make setup      # Python deps (uv) + web deps (npm ci)
make dev        # synthetic data marked MOCK + Vite on http://localhost:5173
```

| Command | What it does |
|---|---|
| `make check` | ruff, pytest, ESLint, TypeScript, Vitest, JSON schema validation, production build |
| `cd web && npm run e2e` | Playwright end-to-end tests on phone (400×800) and desktop (1280×800) |
| `make data` | Real collectors; a failed source falls back to an honest `nodata` status |

## Quality

- **126 pull requests** merged in one weekend, each through CI: lint, types, unit and schema tests, production build, Playwright end-to-end tests and a path guard.
- **840+ unit tests** (Vitest, pytest) and **~250 end-to-end runs** across phone and desktop, uk and en, day and night.
- Accessibility: 44 px touch targets, keyboard navigation, visible focus, verdict as colour **and** text, `prefers-reduced-motion` replaces particles with static arrows.

## How we built it

Spec-driven development with AI agents. A human-written [specification](docs/SPEC.md) and [constitution](CONSTITUTION.md) define the product; each GitHub issue carries acceptance criteria. A [conveyor](docs/PIPELINE.md) of Claude Code and Codex agents picks unblocked issues, writes failing tests first, implements, runs `make check` and opens a PR; CI and humans gate the merge. Every AI session is logged in [docs/AI_LOG.md](docs/AI_LOG.md). All code was written during the hackathon weekend.

## Team AMBER//404

| | Role |
|---|---|
| **Oleksandr** · [@xand0dev](https://github.com/xand0dev) | Architect and team lead: specification, data contracts, verdict engine, CI and agent pipeline, PWA |
| **Maksym** · [@kingsneverdie17](https://github.com/kingsneverdie17) | Weather: wind profile pipeline, interviews with drone operators, pitch |
| **Nastia** · [@Bulka0801](https://github.com/Bulka0801) | Space and business: Galileo, Kp, ERA5 climate, business model, pitch |
| **Ivan** · [@gonivanko](https://github.com/gonivanko) | Map: layers, wind particles, altitude slider, timeline, on-site demo |
| **Olia** · [@oljyaaa](https://github.com/oljyaaa) | Point panel and data: panel, route, drone catalogue |

Built for the **12th CASSINI Hackathon: Space for Peace and Resilience**, Challenge 2: *Space-enabled crisis response and civil resilience*.

## Roadmap

- Verify drone limits with manufacturers and crews.
- Exclude Galileo satellites flagged unusable by the GSC.
- Commercial forecast source: ECMWF Open Data instead of Open-Meteo's non-commercial tier.
- Native app from the same code (Capacitor), offline overlays from crews' own map files.

## Licence

**Code:** [MIT](LICENSE).

**Data and fonts** keep their own licences. Some are **non-commercial**:

| Source | Licence |
|---|---|
| Open-Meteo forecast, elevation and ERA5 archive | CC BY 4.0, non-commercial free tier |
| Copernicus ERA5, DEM GLO-90 | Copernicus licence; DEM © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under the EU Copernicus programme |
| Sentinel-2 cloudless by EOX (Copernicus Sentinel data 2020) | CC BY-NC-SA 4.0 |
| OpenStreetMap (optional online layer) | ODbL, © OpenStreetMap contributors |
| CelesTrak (Galileo orbits), NOAA SWPC (Kp) | Open access |
| Natural Earth (borders, rivers, lakes) | Public domain |
| Roboto Condensed | SIL Open Font License 1.1 |

Full provenance: [docs/SOURCES.md](docs/SOURCES.md).

---

<sub>AMBER Sky is weather decision support, not an official forecast or a flight clearance. GO means “within the selected profile limits”, not “safe”. Always follow local regulations and your own judgement.</sub>
