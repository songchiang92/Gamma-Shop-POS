const { test, expect } = require('../../utils/fixtures')
const { DashboardPage } = require('../../pages/DashboardPage')
const { adminSession, createProduct, paidOrder } = require('../../utils/apiClient')

test.describe('Sales dashboard', () => {
  let dashboard, admin
  test.beforeEach(async ({ page, shot, openAs }) => {
    admin = await adminSession()
    await paidOrder() // 2 x 12.34, so there is always a sale today
    dashboard = new DashboardPage(page, shot)
    await openAs(admin)
  })
  const number = async (locator) => Number((await locator.innerText()).replace(/[^\d.]/g, ''))

  test('TC-DASHBOARD-01 totals and top products', async () => {
    await dashboard.open()
    const [revenue, orders] = [await number(dashboard.tile('revenue')), await number(dashboard.tile('orders'))]
    expect(revenue).toBeGreaterThanOrEqual(24.68)
    expect(orders).toBeGreaterThanOrEqual(1)
    expect(await number(dashboard.tile('average'))).toBeCloseTo(revenue / orders, 1)
    await expect(dashboard.topProducts.first()).toContainText('sold')
  })

  test('TC-DASHBOARD-02 read one day from the chart', async ({ change }) => {
    await dashboard.open()
    await change('point at today', async () => {
      await dashboard.pointAtToday()
      await expect(dashboard.tooltip).toContainText('order(s)')
    })
    const revenue = /MYR [\d.]+/.exec(await dashboard.tooltip.innerText())[0]
    await dashboard.showTable()
    await expect(dashboard.tableRows.first()).toContainText(revenue)
  })

  test('TC-DASHBOARD-03 change the period', async ({ change }) => {
    await dashboard.open()
    await dashboard.showTable()
    await expect(dashboard.tableRows).toHaveCount(30)
    await change('period', async () => {
      await dashboard.setPeriod(7)
      await expect(dashboard.tableRows).toHaveCount(7)
    })
  })

  test('TC-DASHBOARD-04 lists products that are low on stock', async () => {
    const low = await createProduct(admin.token, { slotQuantity: 2, lowStockThreshold: 3 })
    const enough = await createProduct(admin.token, { slotQuantity: 4, lowStockThreshold: 3 })
    await dashboard.open()
    await expect(dashboard.lowStockRow(low.id)).toContainText(low.name)
    await expect(dashboard.lowStockRow(enough.id)).toHaveCount(0)
    await dashboard.manageProducts()
  })
})
