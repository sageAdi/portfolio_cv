import { defineConfig, devices } from "@playwright/test";

// Override with E2E_PORT to run several test suites side by side.
// Default is not 4321, so a running `astro dev` is never mistaken for the build.
const PORT = Number(process.env.E2E_PORT ?? 4322);

// Tests run against the production build (`astro build`), served by `astro preview`.
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npx astro preview --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
});
