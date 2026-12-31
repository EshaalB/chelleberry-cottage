// Walks the real game in the Chrome already on this computer. `npm test`. Each run starts with an empty save.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  timeout: 180_000,
  workers: 1, // one graphics card: two games at once would measure nothing
  reporter: 'list',
  use: { baseURL: 'http://localhost:5173', channel: 'chrome', launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] } },
  webServer: { command: 'npm run dev -- --port 5173 --strictPort', url: 'http://localhost:5173', reuseExistingServer: true },
})
