# AMBER Sky — Taikai submission (draft)

> **Draft** (F0, Oleksandr + Nastia @Bulka0801) — ready by Saturday 01:00. Nastia copies the draft to Taikai, updates Status and adds the video on Sunday at 14:00, and **submits on Sunday at 15:00 CET** (backup: Maksym). Deadline: 16:00 Kyiv (14:00 UTC).
> Source of truth: `docs/SPEC.md`. Add no figures absent from SPEC or the live build.

## Taikai fields

| Field | Value |
|---|---|
| Project name | AMBER Sky |
| Team | AMBER//404 |
| Challenge | Challenge 2 — Space-enabled crisis response and civil resilience |
| Tagline | Wind at every altitude and a GO / CAUTION / NO-GO verdict for your drone, hour by hour, over all of Ukraine. |
| Live demo | https://xand0dev.github.io/amber404-sky/ |
| Repository | https://github.com/xand0dev/amber404-sky (MIT) |
| Video | TODO (Nastia, Sunday 14:00) |
| Pitch | Nastia and Maksym |
| Unique hardware | None. Runs in any modern browser; phone-first PWA that works offline after the first load. |
| APIs, SDKs, frameworks, libraries | See [APIs and data sources](#apis-and-data-sources) and [Software](#software) below. |

## Description

**AMBER Sky** is a dual-use weather map for drone operators over Ukraine: emergency services, demining teams, farmers and defence crews. In 30 seconds a crew sees wind direction and speed at any altitude from 10 to 1000 m, the cloud base, gusts and icing, and gets a GO / CAUTION / NO-GO verdict with reasons for a specific drone class, for every hour of the next 48 hours.

**Problem.** In Ukraine drones fly every day for many tasks: rescuers of the State Emergency Service (DSNS) inspecting damage and searching for people, demining teams surveying fields, agricultural operators spraying crops, and defence crews. Before every flight each of them decides whether to fly, at what altitude, and whether the battery will last the way back. The requirements come from a call with an experienced drone operator on 26 November: operators look at wind by altitude (the "small sky" up to about 90 m, layers up to 500 m) and the dew point (clouds), for any point on the map, and want to save and share the weather. Today they combine tools: Windy gives a map without a verdict; UAV Forecast gives a verdict without a map, for one point, often one subscription shared by five people. Wind that is fine at 10 m can ground a heavy multicopter at 120 m.

**First feedback.** One anonymous survey response from a drone operator with over 2 years of experience, after a phone demo on 28 November (one answer, not statistics): the flight range view was rated useful; the main risk they named is flying back against the wind with a drained battery, which is exactly what the flight range computes. They did not understand the GO / CAUTION / NO-GO verdict (trust 1 of 5), so we added a plain-language explanation and a "What is this?" note to the point panel the same day. Full answers: `docs/pitch/interviews.md`.

**Users.** One engine, several markets: emergency services (DSNS) and demining teams that fly in disrupted areas with poor connectivity; agricultural drone operators in the field; and defence crews flying FPV, heavy multicopters and fixed-wing VTOL drones. Weather is dual-use; the product is weather and flight readiness only.

**What it does.**
- A live wind map of Ukraine: particles flow with the wind at the chosen altitude, colour shows speed. Layers: wind, cloud base, gusts, "Can fly" verdict, icing, temperature, visibility.
- Offline basemaps include Relief and Satellite. The sharper Satellite view loads four static image sections at about 290 m per pixel when zooming in, identical for everyone and available offline once cached. Maximum zoom shows about 0.8 km across the screen; this is the view width, not the satellite or forecast resolution.
- Optional online basemaps: "Streets" (OpenStreetMap) and "Satellite 10 m" (EOX Sentinel-2 cloudless WMTS), only by explicit user choice. The menu warns that the map server sees which area you view. The online choice is not saved: restarting returns to an offline basemap.
- "My location" centres the map on the phone's position. GPS stays on the device and is not sent anywhere by the app; location permission is required. Online basemap requests can still reveal the viewed area.
- Click any point: verdict with up to four reasons and numbers, explained in plain words for the chosen drone and altitude ("Do not fly: FPV 7″ at 50 m — the weather is beyond the drone limits"), and the next flight window of at least 2 GO hours.
- Point panel: wind profile from 10 to 500 m (1000 m for fixed wings) with the drone's working band and wind shear ≥ 45°; a 24-hour table of altitudes × hours; a 24-hour weather table (wind at 10/80/120 m, gusts, temperature, precipitation, visibility, icing, Kp, Galileo) with the same limits as the verdict; terrain height from Copernicus DEM with a "mountains: local wind may differ" warning.
- A 48-hour timeline with play: watch a front pass and see when the window opens.
- Seven drone classes (FPV 7 and 10 inch, recon quadcopter, heavy multicopter, electric and fuel fixed wing, agro drone) plus "my drone": mass, payload, battery or fuel. Flight time accounts for cold and payload, with a 20% reserve.
- Flight range: from a launch point, the area the drone can reach and return from in the current wind. A to B route: headwind and crosswind profile, time there and back, and the best altitude.
- Galileo panel: visible Galileo satellites above 10 degrees and Galileo-only PDOP for 16 regional centres; geomagnetic Kp index.
- Climate from Copernicus ERA5 in the point panel: for the nearest of 5 cities and the chosen drone class, the share of hours per month in 2025 when the drone would have been within its profile ("In December, N% of hours are flyable").

**How the verdict works.** NO-GO if wind or gusts exceed the drone limits, the drone would be inside cloud, temperature is below the minimum, precipitation exceeds the limit, or icing conditions apply. CAUTION near the limits, with visibility under 1 km, Kp of 5 or more, or weak Galileo geometry (fewer than 6 satellites or PDOP above 4). Otherwise GO, shown as "within profile", never as "safe". No data is shown as "no data", never as GO. Drone limits and the icing rule are marked as assumptions until checked against manufacturer data and operators.

**Phone first and OPSEC.** AMBER Sky is a static Progressive Web App: no backend, accounts or browser keys. Everyone downloads identical forecast files; saved points, routes and custom drones stay in the browser. Offline basemaps and Own map are the default options. Online tile requests reveal the viewed area to the provider. Cached forecasts work offline with their age visible; online basemaps need connectivity. Weather and flight readiness only: no targets, guidance, front line or tracking.

Basemap behaviour follows [SPEC §7.6a, v16](../SPEC.md) and the map code. GO means "within profile", never "safe".

**How it is built.** A Python pipeline runs every 3 hours in GitHub Actions: it collects a 48-hour forecast on a 0.5 degree grid over Ukraine (684 points), interpolates wind (u, v) from model levels to 16 altitudes, computes Galileo visibility and PDOP from Celestrak orbits, reads Kp from NOAA, validates every file against JSON schemas and deploys static JSON. The web app is React and TypeScript with Canvas 2D and SVG; the verdict, flight range, route and energy logic is pure TypeScript, ready for a native app via Capacitor. Borders are the Natural Earth Ukraine point-of-view version (Crimea is Ukraine). The code was written during the hackathon by Claude Code and Codex agents from a specification; humans wrote the specification and check acceptance criteria. Every AI session is logged in the repository.

**Business.** Free for emergency services, demining teams and defence crews. Paid subscription for agricultural drone operators and service companies; the commercial version moves the forecast from Open-Meteo (non-commercial licence) to ECMWF Open Data. Details: `docs/pitch/business.md`.

**What is next.** Verify drone limits with manufacturers and crews; exclude Galileo satellites flagged unusable by the GSC; native app from the same code; offline map overlays from the crew's own map files.

## EU space data

- **Copernicus ERA5** (climate reanalysis): hourly wind at 10 m and 100 m, gusts, temperature, precipitation and humidity for 2025 in 5 cities. It gives the statistics forecast apps do not have: how many hours per month each drone class could fly. Accessed through the Copernicus Climate Data Store, with the Open-Meteo ERA5 archive as fallback.
- **Galileo**: orbits of the Galileo constellation, propagated with SGP4 every hour for 16 regional centres: number of satellites above a 10 degree mask and Galileo-only PDOP. It shows navigation quality independent of GPS, and weak geometry lowers the verdict to CAUTION.
- **Copernicus DEM (GLO-90)**: terrain height under every point and the offline Relief basemap; where the elevation range inside a 0.5° forecast cell exceeds 500 m the panel warns that local wind may differ. Flight altitudes are above ground.
- **Copernicus Sentinel-2** (EOX Sentinel-2 cloudless mosaic): the offline Satellite basemap, a static file identical for everyone (no tile requests that would reveal the viewed area).
- **ECMWF**: the forecast models behind the map assimilate satellite observations; ECMWF Open Data is the path for the commercial version.

**Why it matters for Challenge 2.** Galileo: navigation quality in GNSS-degraded environments (the challenge's own example) is part of every verdict. Copernicus: ERA5 adds the long-term statistics forecast apps lack, and DEM and Sentinel-2 give offline context in disrupted areas with poor connectivity.

## Team and roles

All members with brief biographies are required on the Taikai project page (T&C §2.4.1). **Each member fills in their own one-line bio** (study / work, relevant skills); we do not invent them.

| Who | Role | Feature |
|---|---|---|
| Oleksandr @xand0dev | Architect, team lead: specification, data contracts, verdict engine, CI and the agent pipeline, PWA | F0 |
| Maksym @kingsneverdie17 | Weather: wind profile pipeline, interviews with drone operators; pitches; backup submitter | F1 |
| Nastia @Bulka0801 | Space and business: Galileo, Kp, ERA5 climate, business model; pitches and submits on Taikai | F2 |
| Ivan @gonivanko | Map: layers, wind particles, altitude slider, timeline; on site with organisers and mentors, tests the demo on a phone | F3 |
| Olia @oljyaaa | Point panel and data: panel, route, drone catalogue; F0 on duty at the weekend | F4 |

## APIs and data sources

| Source | Endpoint | What we use | Licence / access |
|---|---|---|---|
| Open-Meteo Forecast API | `https://api.open-meteo.com/v1/forecast` | 48-hour wind at 10/80/120/180 m and pressure levels 1000–850 hPa, gusts, temperature, precipitation, humidity, visibility; batches of up to 120 points | CC BY 4.0, non-commercial |
| ECMWF Open Data (IFS) | `https://data.ecmwf.int` | Plan B and commercial version | Licence to be checked |
| Copernicus ERA5 (CDS API) | `https://cds.climate.copernicus.eu` | Hourly climate 2025, 5 cities | Copernicus licence, account |
| Open-Meteo Historical (ERA5) | `https://archive-api.open-meteo.com/v1/archive` (`models=era5`) | ERA5 fallback | CC BY 4.0 |
| Celestrak GP, Galileo | `https://celestrak.org/NORAD/elements/gp.php?GROUP=galileo&FORMAT=tle` | Galileo orbits (TLE) | Open |
| NOAA SWPC Kp forecast | `https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json` | Kp, 3-hour intervals | Open |
| Natural Earth | `ne_10m_admin_0_countries_ukr` | Borders, Ukraine point of view | Public domain |

## Software

- Web: TypeScript, React, Vite, Canvas 2D and SVG; tests with Vitest, Testing Library and Playwright; ESLint; JSON Schema checks with Ajv.
- Pipeline: Python 3.12 with uv, httpx, jsonschema, pyshp, skyfield (reference for SGP4 tests); tests with pytest; ruff.
- CI and hosting: GitHub Actions, GitHub Pages.
- Development: code written during the hackathon with Claude Code agents from a specification (`docs/AI_LOG.md`).

The app itself has no API server: it reads static JSON files (`meta.json`, `profile.json`, `galileo.json`, `kp.json`, `climate.json`) described by JSON schemas in `contracts/`.

## Status

Nastia updates this from the live site on Sunday at 14:00; submit only what actually works (draft snapshot: Saturday 28 November):

| Part | Draft | Sunday 14:00 |
|---|---|---|
| Verdict, flight window, flight range, route, energy (core) | merged | |
| Map, layers, 48-hour timeline, PWA offline | merged / in progress | |
| Optional online basemaps, sharper static Satellite, My location, zoom to about 0.8 km | implemented in code; verify in the presented build | |
| A to B route panel | merged | |
| Point panel: wind profile, weather by hour, terrain (Copernicus DEM), plain-language verdict | merged (#152, #155, #104, #157) | |
| Galileo visibility and PDOP | merged | |
| Real forecast pipeline (Open-Meteo) | merged (#59, #66, #82); check the live site shows no MOCK badge | |
| Kp, ERA5 climate | merged (#76, #80); shown in the point panel (#154, #155) | |

## How this maps to the judging criteria

T&C §2.4.2: three criteria, one third each.

| Criterion | Where we show it |
|---|---|
| Relevance to the theme and Challenge 2 | Civil resilience first (DSNS, demining, agro); Galileo navigation quality in GNSS-degraded areas and Copernicus ERA5, DEM and Sentinel-2 are part of the product, not decoration |
| Innovativeness and value for users | Wind at every altitude for the whole country with a per-drone verdict, flight range against the wind, offline phone app; first operator feedback above |
| Quality of the team | Five roles with clear ownership, spec-driven process, every AI session logged; bios on Taikai |

## Before submitting (checklist)
- [ ] The site shows a real forecast no older than 6 hours, without a MOCK badge.
- [ ] Remove Description items unavailable in the live build.
- [ ] Add the video and pitch link to Taikai.
- [ ] All 5 members are in the Taikai project and the project is marked "completed".
- [ ] Taikai page has every required field (T&C §2.4.1): short summary; **all members with brief bios and roles**; link to the theme and Challenge 2; EU space data used; APIs, SDKs, frameworks and libraries; unique hardware ("None"); optional video and GitHub link.
- [ ] Everything on the page is in English.
- [ ] The project has the same location tag as our local hackathon (Playbook: "The project has to have the same tag as the hackathon location").
- [ ] Wording stays weather and flight readiness only (Code of Conduct excludes anything related to violence or firearms): no targets, guidance, ballistics, front line or positions.
