const { readAll, summarise } = require('./coverage')

/** After the run, print which API endpoints were and weren't used. */
module.exports = async function globalTeardown() {
  try {
    const docs = await fetch(`${process.env.API_URL || 'http://localhost:8080'}/v3/api-docs`).then((r) => r.json())
    const { total, throughUi, apiOnly, missing } = summarise(docs, readAll())
    console.log(`\nAPI endpoints used: ${total - missing.length} of ${total} (${throughUi} through the UI, ${apiOnly.length} by direct call)`)
    if (missing.length) console.log(`Not used in this run:\n  ${missing.join('\n  ')}`)
  } catch (error) {
    console.log(`\nCould not work out endpoint coverage: ${error.message}`)
  }
}
