const { reset } = require('./coverage')

/** Fail early with a clear message if the app isn't running. */
module.exports = async function globalSetup(config) {
  const targets = {
    API: `${process.env.API_URL || 'http://localhost:8080'}/api/products?size=1`,
    UI: config.projects[0].use.baseURL,
  }
  for (const [name, url] of Object.entries(targets)) {
    const ok = await fetch(url).then((r) => r.ok, () => false)
    if (!ok) throw new Error(`The ${name} is not answering at ${url}. Start it, or use "npm run test:isolated".`)
  }
  reset()
}
