import { defineConfig, devices } from "@playwright/test";

// The tests run against a production build that talks to a local stand-in for
// Supabase (tests/e2e/mock/supabase.mjs). Map tiles are stubbed per test
// (tests/e2e/fixtures.ts) and address search hits the mock's /__photon, so nothing leaves the machine.
const MOCK_PORT = 54321;
const APP_PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${APP_PORT}`,
    trace: "off",
    locale: "en-GB",
    timezoneId: "Africa/Lagos",
    geolocation: { latitude: 6.5244, longitude: 3.3792 },
    permissions: ["geolocation"],
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    {
      command: `node tests/e2e/mock/supabase.mjs`,
      url: `http://localhost:${MOCK_PORT}/__state`,
      env: { MOCK_SUPABASE_PORT: String(MOCK_PORT) },
      reuseExistingServer: !process.env.CI,
    },
    {
      // Set E2E_SKIP_BUILD=1 to reuse an existing build made with the same env.
      command: `${process.env.E2E_SKIP_BUILD ? "" : "npm run build && "}npx next start -p ${APP_PORT}`,
      url: `http://localhost:${APP_PORT}/about`,
      timeout: 300_000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${MOCK_PORT}`,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_e2e",
        NEXT_PUBLIC_SITE_URL: `http://localhost:${APP_PORT}`,
        NEXT_PUBLIC_MAP_STYLE_URL: `http://localhost:${MOCK_PORT}/__map-style.json`,
        // Address search is proxied by /api/geocode; point it at the mock's Photon stand-in.
        PHOTON_URL: `http://localhost:${MOCK_PORT}/__photon`,
        NOMINATIM_URL: `http://localhost:${MOCK_PORT}/__nominatim`,
        // In-app directions (/api/directions) use the mock's routing stand-ins.
        OSRM_URL: `http://localhost:${MOCK_PORT}/__osrm`,
        VALHALLA_URL: `http://localhost:${MOCK_PORT}/__valhalla`,
        OSRM_DEMO_URL: `http://localhost:${MOCK_PORT}/__osrm-demo`,
      },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
