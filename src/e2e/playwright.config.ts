import { defineConfig, devices } from '@playwright/test';

const API_PORT = 5131;
const WEB_PORT = 5273;
export const CONNECTION =
  process.env.E2E_CONNECTION ??
  'Server=.\\SQLEXPRESS;Database=FunFinder_E2E;Trusted_Connection=True;TrustServerCertificate=True;';

// A dedicated database and ports so end-to-end runs never touch dev data or a running dev server.
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  // In CI, write an HTML report (uploaded on failure) and use the Google Chrome installed on the runner.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: { baseURL: `http://localhost:${WEB_PORT}`, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: process.env.CI ? 'chrome' : undefined },
    },
  ],
  webServer: [
    {
      command: 'node reset-db.mjs && dotnet run --project ../FunFinder.Api --no-launch-profile',
      url: `http://localhost:${API_PORT}/api/health`,
      env: {
        ASPNETCORE_ENVIRONMENT: 'Development',
        ASPNETCORE_URLS: `http://localhost:${API_PORT}`,
        ConnectionStrings__DefaultConnection: CONNECTION,
      },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `npm run dev -- --port ${WEB_PORT} --strictPort`,
      cwd: '../FunFinder.Web',
      url: `http://localhost:${WEB_PORT}`,
      env: { API_URL: `http://localhost:${API_PORT}` },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});

