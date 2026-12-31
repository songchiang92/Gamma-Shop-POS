const base = require('@playwright/test')
const fs = require('fs')
const path = require('path')
const { record } = require('./coverage')
const { useSession, openApp } = require('./session')

function slug(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

/**
 * Custom fixtures:
 *  - shot(label)           numbered full-page screenshot, saved under
 *                          screenshots/<folder>/<spec>/<test>/ and attached to the HTML report.
 *                          Page objects call it before leaving a page.
 *  - change(label, action) screenshot, run the action, screenshot again: a before/after pair.
 *  - openAs(session)       open the app already logged in (no session = signed out).
 *  - automatic             accepts confirm() prompts, records API calls, and takes a final screenshot.
 */
const test = base.test.extend({
  shot: async ({ page }, use, testInfo) => {
    let counter = 0
    const spec = path.relative(testInfo.project.testDir, testInfo.file).replace(/\.spec\.js$/, '')
    const dir = path.join(__dirname, '..', 'screenshots', spec, slug(testInfo.title))
    fs.rmSync(dir, { recursive: true, force: true }) // only this test's pictures from an earlier run
    fs.mkdirSync(dir, { recursive: true })

    await use(async (label) => {
      counter += 1
      const name = `${String(counter).padStart(2, '0')}-${slug(label)}`
      const file = path.join(dir, `${name}.png`)
      await page.screenshot({ path: file, fullPage: true, animations: 'disabled' })
      await testInfo.attach(name, { path: file, contentType: 'image/png' })
    })
  },

  change: async ({ shot }, use) => {
    await use(async (label, action) => {
      await shot(`before ${label}`)
      const result = await action()
      await shot(`after ${label}`)
      return result
    })
  },

  openAs: async ({ page }, use) => {
    await use(async (session) => {
      if (session) await useSession(page, session)
      await openApp(page)
    })
  },

  automatic: [
    async ({ page, shot }, use) => {
      page.on('dialog', (dialog) => dialog.accept().catch(() => {}))
      page.on('request', (request) => record('ui', request.method(), request.url()))
      await use()
      if (page.url() !== 'about:blank') await shot('final screen').catch(() => {})
    },
    { auto: true },
  ],
})

module.exports = { test, expect: base.expect, slug }
