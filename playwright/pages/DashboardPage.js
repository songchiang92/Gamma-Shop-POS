const { BasePage } = require('./BasePage')
const { safeClick, safeSelect } = require('../utils/safeAction')

class DashboardPage extends BasePage {
  async open() {
    await this.navTo('dashboard', 'Dashboard')
    await this.chart.waitFor()
  }

  /** days: 7 | 30 | 90 */
  async setPeriod(days) {
    await safeSelect(this.byTestId('dashboard-period'), String(days), 'dashboard-period')
  }

  /** name: revenue | orders | average | low-stock-count */
  tile(name) {
    return this.byTestId(`dashboard-${name}`)
  }

  get chart() {
    return this.byTestId('dashboard-sales-chart')
  }

  get tooltip() {
    return this.byTestId('dashboard-chart-tooltip')
  }

  /** Points at the last day of the chart. */
  async pointAtToday() {
    const { width, height } = await this.chart.boundingBox()
    await this.chart.hover({ position: { x: width - 22, y: height / 2 } })
  }

  async showTable() {
    await safeClick(this.byTestId('dashboard-show-table'), 'dashboard-show-table')
  }

  get tableRows() {
    return this.byTestId('dashboard-sales-table').locator('tbody tr')
  }

  get topProducts() {
    return this.page.locator('[data-testid^="dashboard-top-product-"]')
  }

  lowStockRow(id) {
    return this.byTestId(`dashboard-low-stock-${id}`)
  }

  async manageProducts() {
    await this.shot('before-nav-to-products')
    await safeClick(this.byTestId('dashboard-manage-products'), 'dashboard-manage-products')
    await this.heading('Products').waitFor()
  }
}

module.exports = { DashboardPage }
