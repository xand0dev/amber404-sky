import base from './playwright.config';
import { defineConfig } from '@playwright/test';
const PORT = 4302;
export default defineConfig({ ...base, use: { ...base.use, baseURL: `http://localhost:${PORT}` },
  webServer: { command: `npm run build && npm run preview -- --port ${PORT} --strictPort`, url: `http://localhost:${PORT}`, reuseExistingServer: false, timeout: 180_000 } });
