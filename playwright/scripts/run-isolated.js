/**
 * Runs the tests against a throwaway copy of the app, so your own shop data is never touched:
 *   1. builds and starts the API on :8080 and the UI on :5173
 *   2. the API creates the temporary MySQL database and its tables by itself (Flyway)
 *   3. runs Playwright (extra arguments are passed on)
 *   4. stops both and deletes the temporary database and uploads
 *
 * Needs: MySQL running, gamma-shop-api/.env.properties (or the same settings as
 * environment variables, as GitHub Actions does), and ports 8080 and 5173 free.
 */
const { spawn } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { startApp, connectMysql, buildApi, requireFreePorts } = require('../../scripts/local-app')

const DB = `gamma_shop_e2e_${process.pid}`
// half the processor cores, leaving room for the API, UI and MySQL
const WORKERS = Math.max(1, Math.min(6, Math.floor(os.cpus().length / 2)))
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'gamma-e2e-'))

async function main() {
  const sql = connectMysql()
  await requireFreePorts()
  buildApi()

  let app
  let created = false
  const cleanUp = async () => {
    await app?.stop()
    if (created) sql(`DROP DATABASE IF EXISTS ${DB};`)
    created = false
    fs.rmSync(temp, { recursive: true, force: true })
  }
  process.on('SIGINT', () => cleanUp().finally(() => process.exit(130)))

  try {
    created = true
    console.log(`Starting the app with temporary database ${DB}...`)
    app = startApp({
      database: DB,
      uploads: path.join(temp, 'uploads'),
      logs: temp,
      env: { AUTH_REQUESTS_PER_MINUTE: '1000', EXPOSE_RESET_TOKEN: 'true' },
    })
    await app.ready

    const tests = spawn(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)], {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      env: { WORKERS: String(WORKERS), STEP_DELAY_MS: '50', ...process.env },
    })
    process.exitCode = await new Promise((resolve) => tests.on('exit', (code) => resolve(code ?? 1)))
    if (process.exitCode) {
      const kept = path.join(__dirname, '..', 'test-results', 'api.log')
      fs.mkdirSync(path.dirname(kept), { recursive: true })
      fs.copyFileSync(app.apiLog, kept)
      console.log('Some tests failed. The API log is in test-results/api.log')
    }
  } finally {
    await cleanUp()
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
