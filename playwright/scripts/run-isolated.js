/**
 * Runs the tests against a throwaway copy of the app, so your own shop data is never touched:
 *   1. creates a temporary MySQL database from gamma-shop-api/sql/schema.sql
 *   2. builds and starts the API on :8080 and the UI on :5173
 *   3. runs Playwright (extra arguments are passed on)
 *   4. stops both and deletes the temporary database and uploads
 *
 * Needs: MySQL running, gamma-shop-api/.env.properties, and ports 8080 and 5173 free.
 */
const { spawn, spawnSync } = require('child_process')
const fs = require('fs')
const net = require('net')
const os = require('os')
const path = require('path')

const ROOT = path.join(__dirname, '..', '..')
const API_DIR = path.join(ROOT, 'gamma-shop-api')
const UI_DIR = path.join(ROOT, 'gamma-shop-ui')
const JAR = path.join(API_DIR, 'target', 'gamma-shop-api-1.0.0.jar')
const DB = `gamma_shop_e2e_${process.pid}`
// half the processor cores, leaving room for the API, UI and MySQL
const WORKERS = Math.max(1, Math.min(6, Math.floor(os.cpus().length / 2)))
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'gamma-e2e-'))

function readSecrets() {
  const file = path.join(API_DIR, '.env.properties')
  if (!fs.existsSync(file)) throw new Error('gamma-shop-api/.env.properties is missing. See the API README, step 3.')
  return Object.fromEntries(
    fs.readFileSync(file, 'utf8').split(/\r?\n/)
      .filter((line) => line.includes('=') && !line.startsWith('#'))
      .map((line) => [line.slice(0, line.indexOf('=')).trim(), line.slice(line.indexOf('=') + 1).trim()]),
  )
}

function findMysql() {
  if (spawnSync('mysql', ['--version']).status === 0) return 'mysql'
  const base = 'C:/Program Files/MySQL'
  const found = fs.existsSync(base)
    ? fs.readdirSync(base).map((dir) => path.join(base, dir, 'bin', 'mysql.exe')).filter((file) => fs.existsSync(file))
    : []
  if (!found.length) throw new Error('The mysql command was not found. Add MySQL Server\'s bin folder to PATH.')
  return found.sort().pop()
}

/** The JDK 21 from Maven's toolchains.xml, or whatever `java` is on PATH. */
function findJava() {
  const file = path.join(os.homedir(), '.m2', 'toolchains.xml')
  const home = fs.existsSync(file) && /<jdkHome>(.*?)<\/jdkHome>/.exec(fs.readFileSync(file, 'utf8'))?.[1]
  return home ? path.join(home, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : 'java'
}

const portBusy = (port) =>
  new Promise((resolve) => {
    const socket = net.connect(port, 'localhost', () => { socket.destroy(); resolve(true) })
    socket.on('error', () => resolve(false))
  })

async function waitFor(url, child, name, log) {
  for (let i = 0; i < 90; i++) {
    if (child.exitCode !== null) break
    if (await fetch(url).then((r) => r.ok, () => false)) return
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error(`The ${name} did not start. Last output:\n${fs.readFileSync(log, 'utf8').slice(-2000)}`)
}

async function main() {
  const secrets = readSecrets()
  const mysql = findMysql()
  const user = secrets.DB_USERNAME || 'root'
  const sql = (input) => {
    const result = spawnSync(mysql, ['-h127.0.0.1', `-u${user}`], {
      input, encoding: 'utf8', env: { ...process.env, MYSQL_PWD: secrets.DB_PASSWORD },
    })
    if (result.status !== 0) throw new Error(`MySQL: ${result.stderr || result.error}`)
  }
  for (const port of [8080, 5173]) {
    if (await portBusy(port)) throw new Error(`Port ${port} is in use. Stop the API and UI first, then run this again.`)
  }

  console.log('Building the API...')
  const build = spawnSync('mvn', ['-B', '-q', 'package', '-DskipTests'], { cwd: API_DIR, shell: true, encoding: 'utf8' })
  if (build.status !== 0) throw new Error(`The API build failed:\n${build.stdout}`)

  const children = []
  const start = (name, command, args, options) => {
    const log = path.join(temp, `${name}.log`)
    const out = fs.openSync(log, 'w')
    const child = spawn(command, args, { stdio: ['ignore', out, out], ...options })
    children.push(child)
    return { child, log }
  }

  let created = false
  const cleanUp = async () => {
    await Promise.all(children.splice(0).map((child) => new Promise((resolve) => {
      if (child.exitCode !== null) return resolve()
      child.once('exit', resolve)
      child.kill()
    })))
    if (created) sql(`DROP DATABASE ${DB};`)
    created = false
    fs.rmSync(temp, { recursive: true, force: true })
  }
  process.on('SIGINT', () => cleanUp().finally(() => process.exit(130)))

  try {
    // same schema under a different name, without the line that deletes the real database
    const schema = fs.readFileSync(path.join(API_DIR, 'sql', 'schema.sql'), 'utf8')
      .replace(/^DROP DATABASE.*$/m, '').replace(/\bgamma_shop\b/g, DB)
    if (/^\s*DROP\s/im.test(schema)) throw new Error('schema.sql contains an unexpected DROP; stopping to be safe.')
    created = true
    sql(schema)

    console.log(`Starting the app with temporary database ${DB}...`)
    const api = start('api', findJava(), ['-jar', JAR, `--app.uploads.dir=${path.join(temp, 'uploads')}`], {
      cwd: API_DIR,
      env: {
        ...process.env,
        SPRING_DATASOURCE_URL: `jdbc:mysql://localhost:3306/${DB}?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true`,
        AUTH_REQUESTS_PER_MINUTE: '1000',
        EXPOSE_RESET_TOKEN: 'true',
      },
    })
    const ui = start('ui', process.execPath, ['node_modules/vite/bin/vite.js', '--port', '5173', '--strictPort'], { cwd: UI_DIR })
    await Promise.all([
      waitFor('http://localhost:8080/api/products?size=1', api.child, 'API', api.log),
      waitFor('http://localhost:5173', ui.child, 'UI', ui.log),
    ])

    const tests = spawn(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)], {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      env: { WORKERS: String(WORKERS), STEP_DELAY_MS: '50', ...process.env },
    })
    process.exitCode = await new Promise((resolve) => tests.on('exit', (code) => resolve(code ?? 1)))
    if (process.exitCode) {
      const kept = path.join(__dirname, '..', 'test-results', 'api.log')
      fs.mkdirSync(path.dirname(kept), { recursive: true })
      fs.copyFileSync(api.log, kept)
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
