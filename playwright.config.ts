import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 2,
  timeout: 60000,
  reporter: "list",
  expect: { timeout: 15000 },
  use: {
    baseURL: "http://127.0.0.1:3334",
    browserName: "chromium",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run build && npm start",
    env: {
      PORT: "3334",
      OPENAI_API_KEY: "",
      GENERATED_EXERCISES_PATH: "test-results/generated-exercises.json",
    },
    url: "http://127.0.0.1:3334/api/health",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
