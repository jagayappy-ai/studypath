import fs from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// The tests sign up real (temporary) accounts on the Supabase project in .env.
// The admin tests also read ADMIN_EMAIL and ADMIN_PASSWORD from .env.local.
for (const file of ['.env', '.env.local']) if (fs.existsSync(file)) process.loadEnvFile(file);

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results/output',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  timeout: 60_000,
  // Many checks wait for the real database over the network.
  expect: { timeout: 10_000 },
  globalSetup: './tests/e2e/support/global-setup.ts',
  globalTeardown: './tests/e2e/support/global-teardown.ts',
  use: {
    baseURL: 'http://localhost:4173',
    ...devices['Desktop Chrome'],
  },
  // Run `npm run build` and `npm run build:admin` first.
  webServer: [
    {
      command: 'npm run preview -- --port 4173 --strictPort',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run preview:admin -- --port 4174 --strictPort',
      url: 'http://localhost:4174',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
