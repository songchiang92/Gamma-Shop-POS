/** Records which API endpoints the tests used, so the run can list any that were never exercised. */
const fs = require('fs')
const path = require('path')

const DIR = path.join(__dirname, '..', '.coverage')

function record(source, method, url) {
  const { pathname } = new URL(url, 'http://localhost')
  if (!pathname.startsWith('/api/') || method === 'OPTIONS') return
  fs.mkdirSync(DIR, { recursive: true })
  fs.appendFileSync(path.join(DIR, `${process.pid}.txt`), `${source} ${method} ${pathname}\n`)
}

function reset() {
  fs.rmSync(DIR, { recursive: true, force: true })
}

function readAll() {
  if (!fs.existsSync(DIR)) return []
  const lines = fs.readdirSync(DIR).flatMap((f) => fs.readFileSync(path.join(DIR, f), 'utf8').split('\n'))
  return [...new Set(lines.filter(Boolean))].map((line) => {
    const [source, method, pathname] = line.split(' ')
    return { source, method, pathname }
  })
}

/** Matches recorded calls to the API's own list of endpoints (/v3/api-docs). */
function summarise(openApi, calls) {
  const endpoints = Object.entries(openApi.paths).flatMap(([template, methods]) =>
    Object.keys(methods).map((method) => ({ method: method.toUpperCase(), template })),
  )
  // fixed paths first, so /orders/pending is not mistaken for /orders/{id}
  endpoints.sort((a, b) => (a.template.match(/{/g) || []).length - (b.template.match(/{/g) || []).length)
  const used = { ui: new Set(), api: new Set() }
  for (const call of calls) {
    const hit = endpoints.find(
      (e) => e.method === call.method && new RegExp(`^${e.template.replace(/{[^}]+}/g, '[^/]+')}$`).test(call.pathname),
    )
    if (hit) used[call.source].add(`${hit.method} ${hit.template}`)
  }
  const all = endpoints.map((e) => `${e.method} ${e.template}`)
  return {
    total: all.length,
    throughUi: used.ui.size,
    apiOnly: all.filter((e) => !used.ui.has(e) && used.api.has(e)),
    missing: all.filter((e) => !used.ui.has(e) && !used.api.has(e)),
  }
}

module.exports = { record, reset, readAll, summarise }
