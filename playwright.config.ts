import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  use: { baseURL: "http://localhost:3200", viewport: { width: 1440, height: 900 } },
  webServer: { command: "npm run start -- -p 3200", url: "http://localhost:3200/today", reuseExistingServer: true },
});
