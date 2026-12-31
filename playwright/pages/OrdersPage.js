const { expect } = require('@playwright/test')
const { BasePage } = require('./BasePage')
const { safeClick, safeFill } = require('../utils/safeAction')

class OrdersPage extends BasePage {
  async waitLoaded() {
    await this.heading('My orders').waitFor()
  }

  /** The first order in the list: its numeric id and its order number. */
  async firstOrder() {
    const row = this.page.locator('[data-testid^="order-row-"]').first()
    await expect(row, 'an order row').toBeVisible()
    const testId = await row.getAttribute('data-testid')
    const id = testId.replace('order-row-', '')
    const number = (await row.locator('td').first().innerText()).trim()
    return { id, number }
  }

  detail(id) {
    return this.byTestId(`order-detail-${id}`)
  }

  async openDetails(id) {
    await safeClick(this.byTestId(`order-details-${id}`), `order-details-${id}`)
    await expect(this.detail(id)).toBeVisible()
  }

  /** Start payment: opens the test checkout popup. */
  async startPayment(id) {
    await safeClick(this.byTestId(`order-pay-now-${id}`), `order-pay-now-${id}`)
    await this.checkoutOpen(id)
    await this.shot('after-payment-intent-popup')
  }

  async simulatePaymentSuccess(id) {
    await safeClick(this.byTestId(`order-pay-success-${id}`), `order-pay-success-${id}`)
    await expect(this.byTestId('orders-notice')).toContainText('Payment received')
    await expect(this.page.locator('.modal')).toHaveCount(0)
    await this.shot('after-simulate-payment-success')
    await expect(this.detail(id)).toContainText('PAID')
  }

  async simulatePaymentFailure(id) {
    await safeClick(this.byTestId(`order-pay-fail-${id}`), `order-pay-fail-${id}`)
    await expect(this.byTestId('orders-error')).toContainText('declined')
    await expect(this.page.locator('.modal')).toHaveCount(0)
    await this.shot('after-simulate-payment-failure')
  }

  async retryPayment(id) {
    await safeClick(this.byTestId(`order-retry-payment-${id}`), `order-retry-payment-${id}`)
    await this.checkoutOpen(id)
  }

  async checkoutOpen(id) {
    await expect(this.byTestId(`order-pay-success-${id}`)).toBeVisible()
    await expect(this.page.locator('.modal.show'), 'the popup has faded in').toHaveCSS('opacity', '1')
  }

  async cancelOrder(id) {
    await safeClick(this.byTestId(`order-cancel-${id}`), `order-cancel-${id}`)
    await expect(this.byTestId('orders-notice')).toBeVisible()
  }

  async requestRefund(id, reason) {
    await safeFill(this.byTestId(`order-refund-reason-${id}`), reason, `order-refund-reason-${id}`)
    await safeClick(this.byTestId(`order-refund-submit-${id}`), `order-refund-submit-${id}`)
    await expect(this.byTestId('orders-notice')).toBeVisible()
  }

  row(id) {
    return this.byTestId(`order-row-${id}`)
  }

  cancelButton(id) {
    return this.byTestId(`order-cancel-${id}`)
  }

  payButton(id) {
    return this.byTestId(`order-pay-now-${id}`)
  }

  get refundRows() {
    return this.page.locator('[data-testid^="my-refund-row-"]')
  }

  get emptyMessage() {
    return this.page.getByText('You have no orders yet.')
  }
}

module.exports = { OrdersPage }
