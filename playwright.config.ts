import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const hasWebBuild = existsSync(
  path.join(process.cwd(), "apps", "web", ".next", "BUILD_ID")
);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 90_000,
  expect: {
    timeout: 15_000
  },
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never" }]]
    : [["list"]],
  use: {
    baseURL: "http://localhost:3020",
    viewport: { width: 1280, height: 720 },
    actionTimeout: 12_000,
    navigationTimeout: 30_000,
    trace: "off",
    screenshot: "off",
    launchOptions: {
      args: [
        "--enable-unsafe-swiftshader",
        "--enable-webgl",
        "--ignore-gpu-blocklist"
      ]
    }
  },
  webServer: [
    {
      command: "pnpm --filter @liars-truco/server exec tsx src/index.ts",
      url: "http://localhost:3001/health",
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: {
        PORT: "3001",
        CLIENT_ORIGIN: "http://localhost:3020",
        NODE_ENV: "development"
      }
    },
    {
      command: hasWebBuild
        ? "pnpm --filter @liars-truco/web exec next start -p 3020"
        : "pnpm --filter @liars-truco/web exec next dev -p 3020",
      url: "http://localhost:3020/jugar",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        NEXT_PUBLIC_GAME_SERVER_URL: "http://localhost:3001"
      }
    }
  ]
});
