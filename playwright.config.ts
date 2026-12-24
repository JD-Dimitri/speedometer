import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e', timeout: 60000, workers: 2, reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173', locale: 'fr-FR', viewport: { width: 390, height: 844 }, permissions: ['geolocation'],
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined, args: ['--enable-unsafe-swiftshader'] }, trace: 'retain-on-failure',
  },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: !process.env.CI },
});
