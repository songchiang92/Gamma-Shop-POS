/**
 * Starts Gamma Shop with a fresh demo shop: node demo/start.js (or double-click start-demo.cmd).
 *   --keep   carry on with the last demo's data instead of resetting it
 *
 * Uses its own database, gamma_shop_demo, and its own pictures folder, demo/uploads.
 * Your real shop (gamma_shop) is never touched. Press Ctrl+C to stop.
 */
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { UI_DIR, startApp, connectMysql, buildApi, requireFreePorts } = require('../scripts/local-app')
const { demoSql, writePictures } = require('./data')

const DB = 'gamma_shop_demo'
const UPLOADS = path.join(__dirname, 'uploads')
const keep = process.argv.includes('--keep')

async function main() {
  const sql = connectMysql()
  await requireFreePorts()
  if (!fs.existsSync(path.join(UI_DIR, 'node_modules'))) {
    console.log('Installing the UI (first time only)...')
    if (spawnSync('npm', ['ci'], { cwd: UI_DIR, shell: true, stdio: 'inherit' }).status !== 0) throw new Error('Installing the UI failed.')
  }
  buildApi()

  const exists = sql(`SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name = '${DB}';`) === '1'
  const fresh = !(keep && exists)
  if (fresh) {
    console.log('Resetting the demo shop...')
    sql(`DROP DATABASE IF EXISTS ${DB};`)
    fs.rmSync(UPLOADS, { recursive: true, force: true })
    writePictures(UPLOADS)
  }

  console.log('Starting the app...')
  const app = startApp({ database: DB, uploads: UPLOADS, logs: os.tmpdir(), env: { EXPOSE_RESET_TOKEN: 'false' } })
  let stopping = false
  const stop = async () => {
    if (stopping) return
    stopping = true
    await app.stop()
  }
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)

  try {
    await app.ready
    if (fresh) {
      // the API creates its demo accounts just after it starts answering
      for (let i = 0; sql('SELECT COUNT(*) FROM users;', DB) !== '3'; i++) {
        if (i === 60) throw new Error(`The demo accounts were not created. See ${app.apiLog}`)
        await new Promise((resolve) => setTimeout(resolve, 500))
      }
      sql(demoSql(), DB)
    }
    console.log(`
Gamma Shop demo is ready:  http://localhost:5173

  Customer  customer@gammashop.local  Customer123!
  Staff     staff@gammashop.local     Staff123!
  Admin     admin@gammashop.local     Admin123!

What to click and say: docs/DEMO_SCRIPT.md
Press Ctrl+C to stop. Starting again gives a fresh demo.`)
    await app.exited
    await new Promise((resolve) => setTimeout(resolve, 500)) // Ctrl+C reaches the app and this script together
    if (!stopping) throw new Error(`The app stopped by itself. See ${app.apiLog}`)
    console.log('Demo stopped.')
  } finally {
    await stop()
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
