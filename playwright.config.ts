import { defineConfig, devices } from '@playwright/test'

// Headless Chromium draws on the processor unless it is told to use the GPU.
const useGpu = process.platform === 'win32' && !process.env.CI
const launchOptions = useGpu ? { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] } : {}

// Tests run against the static build, the same files that get deployed.
// Run `npm run generate` first.
const baseURL = 'http://localhost:4173'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { baseURL, launchOptions, actionTimeout: 5000, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 760 } },
    },
    {
      name: 'phone',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 800 } },
    },
  ],
  webServer: {
    command: 'npm run preview',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
})
