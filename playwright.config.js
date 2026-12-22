import {defineConfig} from '@playwright/test';

const port = Number(process.env.TEST_PORT ?? 5199);
const ci = !!process.env.CI;

// Browser tests run against the production build, so run npm run build first.
// Software WebGL keeps results the same on machines without a graphics card.
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: ci,
  retries: 0,
  // Each page renders 3D on the processor. Hosted runners are about three times
  // slower than a laptop, so give each page two cores and more time there.
  workers: ci ? 2 : 4,
  timeout: ci ? 240_000 : 120_000,
  expect: {timeout: ci ? 90_000 : 45_000},
  reporter: ci ? [['github'], ['list'], ['html', {open: 'never'}]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    viewport: {width: 800, height: 500},
    screenshot: 'only-on-failure',
    trace: 'off',
    launchOptions: {
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    }
  },
  webServer: {
    command: 'node scripts/preview.mjs',
    env: {PORT: String(port)},
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false
  }
});
