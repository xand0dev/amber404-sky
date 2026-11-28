import base from './playwright.config';
export default { ...base, use: { ...base.use, baseURL: 'http://localhost:4198' },
  webServer: { ...base.webServer, command: 'npm run build && npm run preview -- --port 4198 --strictPort', url: 'http://localhost:4198', reuseExistingServer: false } };
