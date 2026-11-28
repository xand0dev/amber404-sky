# Журнал використання AI

Кожна AI-сесія — рядок у **своєму** розділі (так PR не конфліктують). Без секретів. Основа розділу про AI у сабміті (F4).

Формат: `| дата | хто | агент / модель | задача | файли | перевірка | PR |`

## F0

| Дата | Хто | Агент / модель | Задача | Файли | Перевірка | PR |
|---|---|---|---|---|---|---|
| 2026-11-27 19:30–20:00 Київ | Олександр | Claude Code / Claude Opus 5.5 | F0: каркас web і pipeline, core (вердикт, вікно, енергія, зона, маршрут, зсув), mocks, кордони NE Ukraine POV, схеми, CI, автомерж, deploy, runner | `web/`, `pipeline/`, `contracts/`, `.github/`, `scripts/`, `Makefile` | `make check`: ruff, 9 pytest, eslint, tsc, 50 vitest, схеми, build; екран на mocks у браузері 375 px | прямий коміт у main (початок) |

## F1

| Дата | Хто | Агент / модель | Задача | Файли | Перевірка | PR |
|---|---|---|---|---|---|---|
| 2026-11-27 20:45–21:31 Київ | Максим | Claude Code / Claude Opus 5.5 | #1 збір Open-Meteo пакетами ≤ 120, повтори на 429, пакет не завантажився → null | `pipeline/sky/forecast/fetch.py`, `pipeline/tests/forecast/` | 12 тестів F1 на справжній фікстурі; pytest 34 passed; ruff, eslint, tsc, vitest, схеми, build (кроки `make check` вручну — uv/make ще не в PATH) | #59 |
| 2026-11-27 21:31–22:04 Київ | Максим | Claude Code / Claude Opus 5.5 | #2 пакування у profile.json: u, v → 16 висот | `pipeline/sky/forecast/fetch.py`, `pipeline/tests/forecast/` | 26 тестів F1; `make check` зелений (62 pytest, 291 vitest); знайдено й передано F0 #62 | #66 |
| 2026-11-27 21:40–22:10 Київ | Максим | Claude Code / Claude Opus 5.5 | #3 живий `make data`, контроль Києва; план Б ECMWF | `pipeline/sky/forecast/fetch.py`, `pipeline/tests/forecast/test_control.py`, `specs/F1/spec.md` | 31 тест F1; живий `make data`: 100 % не null, `openmeteo ok`; `check-web` локально — tsc падав через #84 (F4), у CI зелений | #82 |
| 2026-11-27 22:15–22:24 Київ | Максим | Claude Code / Claude Opus 5.5 | #4 шаблон розмов з операторами: OPSEC, питання, картки (розмови — людина) | `docs/pitch/interviews.md` | guard: own F1; CI зелений; жодних вигаданих розмов | #90 |
| 2026-11-27 22:30–22:54 Київ | Максим | Claude Code / Claude Opus 5.5 | #93 план Б §12: цілий попередній прогноз з Pages ≤ 12 год, `_fetchedAt`; рішення F0 — #95 | `pipeline/sky/forecast/fetch.py`, `pipeline/tests/forecast/test_fallback.py` | 7 тестів (наскрізно через `build()`); pytest 105 passed; живі Pages → OK; CI зелений | #96 |
| 2026-11-27 22:55–23:15 Київ | Максим | Claude Code / Claude Opus 5.5 | аудит F1 за Конституцією: spec ← план Б і #4, пропущені рядки AI_LOG, точний час рядків, питання F0 про назву файлу в AC | `specs/F1/spec.md`, `docs/AI_LOG.md` | повний `make check` локально (Windows) зелений: pytest 105, vitest 350, build | #106 |
| 2026-11-27 23:47–23:50 Київ | Максим | Claude Code / Claude Opus 5.5 | шпаргалка F1 до пітчу й порядок денний синку сб 10:00 | `specs/F1/pitch-notes.md`, `specs/F1/sync-sat-10.md` | числа — з коду й живих прогонів 27.11; guard own | #111 |
| 2026-11-28 00:09–00:12 Київ | Максим | Claude Code / Claude Opus 5.5 | синк сб 10:00 — оновлено стан F3 з GitHub | `specs/F1/sync-sat-10.md` | guard own | #115 |
| 2026-11-28 00:24–00:26 Київ | Максим | Claude Code / Claude Opus 5.5 | #4 розмови: один список питань | `docs/pitch/interviews.md` | guard own; розмов не вигадано | #120 |
| 2026-11-28 13:50–13:55 Київ | Максим | Claude Code / Claude Opus 5.5 | #139 B1/B2: 429 → `Retry-After` / ≥ 60 с, бюджет пауз 15 хв, пауза 10 с, фінальна спроба пакетів (цілим або `None`) | `pipeline/sky/forecast/fetch.py`, `pipeline/tests/forecast/`, `specs/F1/spec.md` | pytest зелений; CI зелений; після мержу `openmeteo ok`, 100 % не null | #148 |
| 2026-11-28 14:10–14:12 Київ | Максим | Claude Code / Claude Opus 5.5 | #4 анкета оператора 1 (Google Форма, анонімно): відповіді дослівно й висновки | `docs/pitch/interviews.md` | OPSEC перевірено; цитата зі згодою; нічого не тлумачено | #149 |
| 2026-11-28 22:33–22:37 Київ | Максим | Claude Code / Claude Opus 5.5 | #139 C: план Б і для `partial` — бракує > 10 % сітки → цілий попередній повний прогноз ≤ 12 год, без змішування | `pipeline/sky/forecast/fetch.py`, `pipeline/tests/forecast/test_fallback.py`, `specs/F1/spec.md` | pytest 144 passed; ruff; CI зелений | #195 |

## F2

| Дата | Хто | Агент / модель | Задача | Файли | Перевірка | PR |
|---|---|---|---|---|---|---|

## F3

| Дата | Хто | Агент / модель | Задача | Файли | Перевірка | PR |
|---|---|---|---|---|---|---|
| 2026-11-27 21:00–21:45 Київ | Іван | Claude Code / Claude Opus 5.5 | F3 #9: плавне поле шару, легенда зі шкалою §7.6 | `web/src/features/map/`, `web/src/features/layers/`, `specs/F3/` | `make check` зелений (219 vitest); Playwright 400 px і 1280 px: без гор. скролу, перемикання шару/години 17–55 мс, консоль чиста | #9 |
| 2026-11-27 22:10–22:50 Київ | Іван | Claude Code / Claude Opus 5.5 | F3 #10: частинки вітру обраної висоти, reduced motion → стрілки | `web/src/features/map/`, `specs/F3/` | `make check` зелений (230 vitest); Playwright 400/1280 px × motion/reduce: без гор. скролу, кнопки 44 px, частинки рухаються 60 fps, клік обирає точку, консоль чиста | #10 |
| 2026-11-27 23:00–23:30 Київ | Іван | Claude Code / Claude Opus 5.5 | F3 #12: підказка при наведенні (вітер, пориви, темп., видимість, вердикт) | `web/src/features/map/`, `specs/F3/` | `make check` зелений (300 vitest), `npm run e2e` 12 passed; Playwright 1280/400 px: підказка в межах карти, значення = панель, без гор. скролу, консоль чиста | #12 |
| 2026-11-27 23:40–00:30 Київ | Іван | Claude Code / Claude Opus 5.5 | F3 #13: 📷 знімок карти зі штампом, share / завантаження | `web/src/features/map/`, `specs/F3/` | `make check` зелений (312 vitest), `npm run e2e` 12 passed; Playwright: 1280 px завантаження PNG 900×356 за 81 мс; 400 px share з 1 image/png за 129 мс; консоль чиста | #13 |

## F4

| Дата | Хто | Агент / модель | Задача | Файли | Перевірка | PR |
|---|---|---|---|---|---|---|
| 2026-11-27 21:20–22:10 Київ | Оля | Claude Code | #14 панель точки, #15 зона, #16 висоти × години, #18 збережене й звіт, #19 свій дрон, #20 джерела дронів | `web/src/features/panel/`, `web/src/features/route/Route.tsx`, `web/src/app/{App.tsx,state.ts}` (shared), `web/public/data/static/profiles.json` (shared), `docs/SOURCES.md`, `specs/F4/spec.md` | `make check`: ruff, 35 pytest, eslint, tsc, 251 vitest, схеми, build; e2e 12/12 (400 px і 1280 px); скриншоти 400 і 1280 px без горизонтального скролу й помилок консолі | гілки feat/F4-14, -15, -16, -18, -19, -20 |
| 2026-11-27 22:30–22:44 Київ | Оля | Claude Code | чергова F0: рев'ю й злиття #72, #73 (shared), #92 (#84, Іван); рішення «ліміти як у SPEC» | `specs/F4/spec.md`, `docs/SOURCES.md` | CI зелений на кожному; `make check` після злиття | #72, #73, #92, #94 |
| 2026-11-27 22:45–23:08 Київ | Оля | Claude Code | маршрут, одиниці й розкладка часу англійською; issues F0 #107 (зона ігнорує вантаж), #108 (`nameEn`) | `web/src/features/{panel,route}/` | `make check` (357 vitest), e2e 12/12; скан EN — 0 кириличних рядків у 7 блоках F4 | #105 |
| 2026-11-27 23:00 – 28 01:10 Київ | Оля | Claude Code | #101 рельєф (чернетка на mocks); чергова F0: #98 `stuck` розібрано, контракт #102; #108 назви дронів EN | `web/src/features/panel/` | `make check`, e2e; синтетична сітка лише в `dist` | #104 (чернетка), #124 |
| 2026-11-28 11:20–11:45 Київ | Оля | Claude Code | #101 на справжньому `relief.json` (рядок 0 — південь за контрактом #128); чергова F0: конфлікти #123 розв'язано, злито #106, #131, #123; #117 міста латиницею | `web/src/features/panel/` | Київ 110 м без плашки, Говерла ≈ 1100 м — «гори»; `make check` (455 vitest), e2e 116/116 | #104, #123, #132 |
| 2026-11-28 12:15–12:45 Київ | Оля | Claude Code | T3 профіль вітру (§7.5a); регресійний тест колізії регістру; аудит spec і AI_LOG F4 | `web/src/features/panel/`, `specs/F4/spec.md`, `docs/AI_LOG.md` | `make check` (534 vitest), e2e 136/136; 400 / 1280 px | #152, цей PR |
