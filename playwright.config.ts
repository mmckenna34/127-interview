import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from '@playwright/test'

const dataDirectory = mkdtempSync(join(tmpdir(), 'local-intake-e2e-'))
const baseURL = 'http://127.0.0.1:3100'

process.once('exit', () =>
  rmSync(dataDirectory, { recursive: true, force: true }),
)

export default defineConfig({
  testDir: './tests',
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: 'npm run start -- --port 3100',
    url: baseURL,
    env: { INTAKE_DATA_DIR: dataDirectory },
    reuseExistingServer: false,
  },
})
