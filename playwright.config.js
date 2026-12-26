import { defineConfig } from '@playwright/test';

const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
export default defineConfig({
  testDir: 'test',
  timeout: 30000,
  fullyParallel: true,
  workers: 5,
  testMatch: '*.spec.js',
  // Service workers hide requests from the API mocks, so only the offline test turns them on.
  use: { baseURL: 'http://localhost:8123', serviceWorkers: 'block' },
  webServer: { command: 'npm start', url: 'http://localhost:8123', reuseExistingServer: true, stderr: 'ignore' },
  projects: [
    { name: 'chrome-390', use: { ...phone, browserName: 'chromium', channel: 'chrome' } },
    { name: 'safari-390', use: { ...phone, browserName: 'webkit' } },
  ],
});
