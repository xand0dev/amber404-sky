# Промо-відео AMBER Sky — інструкція для Claude Code (Настя)

> Як користуватись: відкрий Claude Code у клоні репо (`git pull`), встав цей файл або напиши
> «Прочитай docs/pitch/video.md і зроби відео». Дедлайн: **готовий mp4 до 13:30**, о 14:00 — YouTube (Unlisted) → Taikai Gallery.
> Старе відео (записи екрана + ffmpeg) не подобається. Треба кінематографічне, з вау-ефектом, якого більше ні в кого не буде.

## 0. Ключ ElevenLabs (голос, музика, звуки)
- Ключ **не передається** разом з репо чи з цим файлом. Два варіанти:
  1. Свій ключ: https://elevenlabs.io → Profile → API Keys (на безкоштовному тарифі голос і звуки є; музика — лише на платному).
  2. Ключ Олександра — він надсилає його **особисто** (Signal / Telegram, не в чат команди), після хакатону перевипускає.
- Тільки в змінну оточення, **ніколи в репо, коміти, логи**:
  ```bash
  export ELEVENLABS_API_KEY='...'
  ```
- Claude: читай ключ лише з `$ELEVENLABS_API_KEY`; усі робочі файли — в окремій теці **поза репо** (`~/amber-video/`). У репо нічого з відео не комітимо.

## 1. Що це за продукт (для сценарію)
- AMBER Sky: карта вітру по висотах 10–1000 м над усією Україною і вердикт GO / CAUTION / NO-GO для класу дрона, по годинах на 48 год. Сайт: https://xand0dev.github.io/amber404-sky/
- Дані ЄС: **Copernicus** (ERA5 клімат, DEM рельєф, Sentinel-2), **Galileo** (кількість супутників і PDOP), плюс прогноз Open-Meteo.
- Факти й формулювання бери **лише** з `docs/pitch/submission.md` і з живого сайту. Не вигадуй цифр, клієнтів, відгуків.

## 2. Жорсткі правила (порушення = відео не годиться)
- **Тільки погода й готовність до вильоту.** Жодних цілей, наведення, вибухів, ударів, лінії фронту, військової техніки в кадрі, відстеження (CONSTITUTION 8).
- Порядок користувачів — **dual-use першим**: рятувальники (ДСНС) → розмінування → агро → екіпажі Сил оборони.
- Крим — Україна (карта сайту вже з кордонами Ukraine POV — не малюй інших карт).
- Ніякого чужого відео, стоку, музики чи шрифтів без ліцензії: все — записи нашого сайту, власна графіка, звук з ElevenLabs.
- Англійською (подача англійською). Тривалість **60–90 с**, 1920×1080, 30 fps, H.264 + AAC; окремо вертикальна 1080×1920 — за бажанням.

## 3. Концепт: «Wind at 10 m is not wind at 120 m»
Кінематографічно: темно, повільні проїзди камери, глибокий бас, мінімум тексту — великий, рідкий, ударний. Кольори сайту (бурштин, зелений GO, червоний NO-GO на темному).

| # | с | Кадр | Звук |
|---|---|---|---|
| 1 | 0–5 | Чорний екран. Тиха буря вітру наростає. Білий текст по слову: **«Wind at 10 m…»** → пауза → **«…is not wind at 120 m.»** | SFX: вітер, що наростає, удар-«hit» на другому рядку |
| 2 | 5–14 | Космос: Земля вночі, повільно обертається; тонкі орбіти Galileo світяться (власна 3D-графіка). Камера пірнає до України | Музика входить: темний епічний пед; VO рядок 1 |
| 3 | 14–24 | Перехід «крізь хмари» в **живу карту**: частинки вітру течуть над Україною. Повільний наїзд камери | VO рядок 2 |
| 4 | 24–34 | Повзунок висоти 10 → 500 м: поле змінює колір прямо на очах. Великий текст «10 m … 500 m» | Підйом напруги (riser) |
| 5 | 34–42 | Шар «Можна летіти»: країна фарбується GO / CAUTION / NO-GO. На вердикті **«МОЖНА / НЕ МОЖНА»** — стоп-кадр | Удар баса, тиша на 0,3 с |
| 6 | 42–52 | Клік по точці → панель: вердикт людською мовою, вікно польоту; зона польоту на карті; маршрут A → B з лінією | Тікання, «UI»-клацання |
| 7 | 52–60 | Смуга 48 год на «play»: фронт проходить, вікно відкривається | Музика розгортається |
| 8 | 60–68 | Титри-силуети користувачів (графіка, без стоку): Rescue · Demining · Agriculture · Defence crews | VO рядок 3 |
| 9 | 68–76 | Телефон у темряві: нічний червоний режим, офлайн | VO рядок 4 |
| 10 | 76–84 | Картки EU space: Copernicus ERA5 · DEM · Sentinel-2 · Galileo | VO рядок 5 |
| 11 | 84–90 | Лого **AMBER Sky**, URL, «Built on Copernicus and Galileo» | Фінальний удар, затухання |

**Голос (VO), чернетка — перевір кожне твердження за `submission.md`:**
1. «Every day in Ukraine, drones fly to save lives: rescue, demining, fields.»
2. «Before each flight, one question: is it safe to fly — at this altitude, this hour?»
3. «AMBER Sky shows wind at every altitude, and a clear verdict for your drone, for the next 48 hours.»
4. «Phone first. Works offline. Nothing about you leaves the device.»
5. «Built on Copernicus and Galileo.» … «AMBER Sky.»

## 4. Як робити (кроки для Claude)
1. **Тека:** `mkdir -p ~/amber-video && cd ~/amber-video`. Потрібні: Node 20+, ffmpeg (`brew install ffmpeg`), Playwright.
2. **Записи сайту в 4K-якості** (Playwright, chromium, `deviceScaleFactor: 2`, viewport 1920×1080, `recordVideo`; перед записом `localStorage.setItem('amber404.tour','1')`, щоб не було онбордингу). Окремий кліп на кожну сцену 3–7, 9 (для 9 — viewport 430×932, кнопка «Ніч»). Рухи миші плавні, повільні; паузи по 1–2 с.
3. **Кінематографічна збірка — Remotion** (`npx create-video@latest`, React): 3D-сцена 2 через `@remotion/three` (сфера Землі, нічна текстура з ліцензією CC0/NASA Black Marble — public domain, орбіти Galileo як світлі еліпси), кліпи сайту з повільним `scale` 1.0 → 1.08, «плівкове» зерно, віньєтка, motion blur на переходах, light leaks, кінетична типографіка. Шрифт — з репо (`web/src/ui/base.css`) або Google Fonts з OFL-ліцензією.
4. **Звук (ElevenLabs API, `xi-api-key: $ELEVENLABS_API_KEY`):**
   - Голос: `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_192`, тіло `{"text": "...", "model_id": "eleven_multilingual_v2", "voice_settings": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.5}}`. Глибокий трейлерний голос: спробуй `JBFqnCBsd6RMkjVDRZzb` або `nPczCjzI2devNBz1zQrb`, обери кращий на слух. Кожен рядок — окремим файлом.
   - Звуки: `POST https://api.elevenlabs.io/v1/sound-generation`, `{"text": "cinematic deep wind gust building, trailer", "duration_seconds": 5}`; також «trailer bass hit», «riser», «soft UI click».
   - Музика: `POST https://api.elevenlabs.io/v1/music`, `{"prompt": "dark epic cinematic trailer score, slow build, deep drums, hopeful ending, no vocals", "music_length_ms": 90000}`. Якщо 401/403 (тариф без музики) — збери пед із SFX або синтезуй в ffmpeg, як у старому відео.
   - Зведення: голос найгучніше, музика під голосом −12 dB (sidechain/ducking), фінал −1 dBTP, гучність ≈ −14 LUFS (`ffmpeg -af loudnorm=I=-14:TP=-1`).
5. **Рендер:** `npx remotion render ... out/AMBER-Sky.mp4 --codec h264 --crf 16`. Перевір: тривалість 60–90 с, звук є, текст читається на телефоні, немає мокових плашок «MOCK».
6. **Самоперевірка перед показом команді:** переглянь кадри (по кадру на сцену) — нічого з §2, всі твердження є в `submission.md`, немає чужих логотипів, крім Copernicus/Galileo у картці «Built on».

## 5. Подача
- YouTube → Upload → **Unlisted** → назва «AMBER Sky — wind at every altitude for drone crews (CASSINI Hackathon)».
- Посилання — у Taikai → Gallery (🎥) і в `docs/pitch/submission.md` рядок «Video» (PR).
- Не встигаємо до 14:00 → беремо старе відео (у Олександра, `AMBER-Sky-promo-voice.mp4`), нове — не блокує подачу о 15:00.
