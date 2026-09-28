import { execSync } from 'node:child_process';
import { defineConfig } from '@playwright/test';

/**
 * E2E suite for the NEET prep app. Runs headless Chromium inside this VM
 * against a local server — no cross-VM networking.
 *
 * The server under test is picked by E2E_SERVER:
 *   dev     → `npm run dev` (fast iteration)
 *   preview → production build + `vite preview` (final pass/fail runs)
 */
const mode = process.env.E2E_SERVER ?? 'dev';
const port = mode === 'preview' ? 4173 : 5173;
/** E2E_BASE_URL=https://… runs the suite against a deployed site (no local server). */
const remoteUrl = process.env.E2E_BASE_URL;

/**
 * Playwright 1.63 prefers the headless-shell binary, which may not be
 * downloaded here; fall back to the full Chromium that is installed.
 */
function findChromium(): string | undefined {
  try {
    const out = execSync('ls -d ~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1', {
      shell: '/bin/bash',
    })
      .toString()
      .trim();
    return out || undefined;
  } catch {
    return undefined;
  }
}
const chromiumExe = process.env.CHROMIUM_EXE ?? findChromium();

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'e2e/report', open: 'never' }]],
  use: {
    baseURL: remoteUrl ?? `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(chromiumExe ? { launchOptions: { executablePath: chromiumExe } } : {}),
  },
  webServer: remoteUrl ? undefined : {
    command:
      mode === 'preview'
        ? `npm run build && npx vite preview --host 127.0.0.1 --port ${port}`
        : `npx vite --host 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: true,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
