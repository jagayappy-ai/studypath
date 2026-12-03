import fs from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Smoke test of the deployed site: npx playwright test -c playwright.live.config.ts
for (const file of ['.env', '.env.local']) if (fs.existsSync(file)) process.loadEnvFile(file);

export default defineConfig({
  testDir: 'tests/live',
  outputDir: 'test-results/live',
  workers: 1,
  reporter: [['list']],
  timeout: 120_000,
  use: {
    baseURL: process.env.LIVE_URL || 'https://studypath-uz.vercel.app',
    ...devices['Desktop Chrome'],
  },
});
