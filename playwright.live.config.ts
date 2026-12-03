import fs from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Smoke test of the deployed site: npx playwright test -c playwright.live.config.ts
if (fs.existsSync('.env')) process.loadEnvFile('.env');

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
