/**
 * Builds and starts the API (:8080) and UI (:5173) on a chosen database.
 * Used by the demo (demo/start.js) and the tests (playwright/scripts/run-isolated.js).
 */
const { spawn, spawnSync } = require('child_process')
const fs = require('fs')
const net = require('net')
const os = require('os')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const API_DIR = path.join(ROOT, 'gamma-shop-api')
const UI_DIR = path.join(ROOT, 'gamma-shop-ui')
const JAR = path.join(API_DIR, 'target', 'gamma-shop-api-1.0.0.jar')

function readSecrets() {
  const file = path.join(API_DIR, '.env.properties')
  if (!fs.existsSync(file) && process.env.DB_PASSWORD) return process.env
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

/** Returns a function that runs SQL. Fails now, with a clear message, if MySQL is off or the password is wrong. */
function connectMysql() {
  const secrets = readSecrets()
  const mysql = findMysql()
  const sql = (input, database) => {
    const result = spawnSync(
      mysql,
      ['-h127.0.0.1', `-u${secrets.DB_USERNAME || 'root'}`, '--default-character-set=utf8mb4', '-N', ...(database ? [database] : [])],
      { input, encoding: 'utf8', env: { ...process.env, MYSQL_PWD: secrets.DB_PASSWORD } },
    )
    if (result.status !== 0) throw new Error(`MySQL: ${result.stderr || result.error}`)
    return result.stdout.trim()
  }
  sql('SELECT 1;')
  return sql
}

async function requireFreePorts() {
  for (const port of [8080, 5173]) {
    if (await portBusy(port)) throw new Error(`Port ${port} is in use. Stop the API and UI first, then run this again.`)
  }
}

function buildApi() {
  console.log('Building the API...')
  const build = spawnSync('mvn', ['-B', '-q', 'package', '-DskipTests'], { cwd: API_DIR, shell: true, encoding: 'utf8' })
  if (build.status !== 0) throw new Error(`The API build failed:\n${build.stdout}${build.stderr}`)
}

/** Starts both. `ready` resolves when they answer; `stop()` ends them. */
function startApp({ database, uploads, logs, env }) {
  const children = []
  const start = (name, command, args, options) => {
    const log = path.join(logs, `${name}.log`)
    const out = fs.openSync(log, 'w')
    const child = spawn(command, args, { stdio: ['ignore', out, out], ...options })
    children.push(child)
    return { child, log }
  }
  const api = start('api', findJava(), ['-jar', JAR, `--app.uploads.dir=${uploads}`], {
    cwd: API_DIR,
    env: {
      ...process.env,
      SPRING_DATASOURCE_URL: `jdbc:mysql://localhost:3306/${database}?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true`,
      ...env,
    },
  })
  const ui = start('ui', process.execPath, ['node_modules/vite/bin/vite.js', '--port', '5173', '--strictPort'], { cwd: UI_DIR })
  return {
    apiLog: api.log,
    ready: Promise.all([
      waitFor('http://localhost:8080/api/products?size=1', api.child, 'API', api.log),
      waitFor('http://localhost:5173', ui.child, 'UI', ui.log),
    ]),
    exited: Promise.race(children.map((child) => new Promise((resolve) => child.once('exit', resolve)))),
    stop: () => Promise.all(children.splice(0).map((child) => new Promise((resolve) => {
      if (child.exitCode !== null || child.signalCode !== null) return resolve()
      child.once('exit', resolve)
      child.kill()
    }))),
  }
}

module.exports = { ROOT, UI_DIR, startApp, connectMysql, buildApi, requireFreePorts }
