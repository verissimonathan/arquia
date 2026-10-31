import { defineConfig, devices } from "@playwright/test";
const deployedUrl=process.env.BASE_URL;
// Serialize WebGL journeys so desktop and mobile do not compete for a software GPU.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 90000,
  use: { baseURL: deployedUrl??"http://127.0.0.1:5173", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: deployedUrl?undefined:[
    {
      command: "npm run dev",
      url: "http://127.0.0.1:5173",
      reuseExistingServer: true,
    },
    {
      command: "npm run dev:server",
      url: "http://127.0.0.1:3001/api/health",
      reuseExistingServer: true,
    },
  ],
});
