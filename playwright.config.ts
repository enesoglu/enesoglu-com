import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  workers: 2,
  use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:4317' },
  webServer: {
    command: process.env.SITE_CADDY ? 'node tests/serve-caddy.mjs' : 'node tests/serve.mjs',
    url: 'http://127.0.0.1:4317',
    reuseExistingServer: false,
  },
})
