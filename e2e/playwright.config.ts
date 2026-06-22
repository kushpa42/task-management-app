import { defineConfig, devices } from "@playwright/test";

const FRONTEND_URL = "http://localhost:5173";
const BACKEND_URL = "http://localhost:5095";

// dotnet@8 on this dev machine is keg-only under /opt/homebrew/opt/dotnet@8.
// On a machine where `dotnet` is already on PATH, these env exports are no-ops.
const dotnetEnv = {
  PATH: `/opt/homebrew/opt/dotnet@8/bin:${process.env.PATH ?? ""}`,
  DOTNET_ROOT: "/opt/homebrew/opt/dotnet@8/libexec",
  // Isolate the E2E run from the dev SQLite file. The shell command below
  // removes it before startup so every run starts from a clean schema.
  ConnectionStrings__Default: "Data Source=app.e2e.db",
  ASPNETCORE_ENVIRONMENT: "Development",
};

export default defineConfig({
  testDir: "./tests",
  // Run serially: a 2-test parallel speedup isn't worth the contention on the
  // single SQLite file the backend webServer holds open.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: FRONTEND_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      name: "backend",
      command: "rm -f app.e2e.db && dotnet run --no-launch-profile --urls http://localhost:5095",
      cwd: "../backend",
      url: `${BACKEND_URL}/swagger/index.html`,
      timeout: 60_000,
      reuseExistingServer: !process.env.CI,
      env: {
        ...dotnetEnv,
        Logging__LogLevel__Microsoft__EntityFrameworkCore: "Warning",
      },
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      name: "frontend",
      command: "npm run dev -- --port 5173 --strictPort",
      cwd: "../frontend",
      url: FRONTEND_URL,
      timeout: 60_000,
      reuseExistingServer: !process.env.CI,
      stdout: "ignore",
      stderr: "pipe",
    },
  ],
});
