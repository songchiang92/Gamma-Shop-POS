const fs = require('fs')
const { test, expect } = require('../../utils/fixtures')
const { ReportsPage } = require('../../pages/ReportsPage')
const { adminSession, orderInStatus } = require('../../utils/apiClient')

const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)

test.describe('Sales reports', () => {
  let reports, product
  test.beforeEach(async ({ page, shot, openAs }) => {
    ;({ product } = await orderInStatus('COMPLETED')) // 2 x 12.34
    reports = new ReportsPage(page, shot)
    await openAs(await adminSession())
    await reports.navTo('reports', 'Reports')
    // a day either side, so a time zone difference can't hide today's order
    await reports.setDateRange(day(-1), day(1))
  })

  test('TC-REPORTS-01 run every report', async ({ change }) => {
    for (const kind of ['daily', 'monthly', 'products', 'revenue']) {
      await change(kind, () => reports.run(kind))
      await expect(reports.rows.first()).toBeVisible()
    }
    await reports.run('products')
    await expect(reports.rows.filter({ hasText: product.name })).toContainText('24.68')
  })

  test('TC-REPORTS-02 limit the top products', async () => {
    await reports.setLimit(1)
    await reports.run('top')
    await expect(reports.rows).toHaveCount(1)
  })

  for (const [id, kind] of [
    ['TC-REPORTS-03', 'daily'],
    ['TC-REPORTS-04', 'monthly'],
    ['TC-REPORTS-05', 'products'],
    ['TC-REPORTS-06', 'top'],
    ['TC-REPORTS-07', 'revenue'],
  ]) {
    test(`${id} export the ${kind} report as CSV and PDF`, async () => {
      const csv = await reports.export(kind, 'csv')
      expect(csv.suggestedFilename()).toBe(`${kind}-report.csv`)
      expect(fs.readFileSync(await csv.path(), 'utf8').trim().split('\n').length).toBeGreaterThan(1)
      const pdf = await reports.export(kind, 'pdf')
      expect(fs.readFileSync(await pdf.path()).subarray(0, 5).toString()).toBe('%PDF-')
    })
  }
})
