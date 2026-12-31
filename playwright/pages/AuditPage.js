const { expect } = require('@playwright/test')
const { BasePage } = require('./BasePage')
const { safeClick, safeFill, safeSelect } = require('../utils/safeAction')

class AuditPage extends BasePage {
  async waitLoaded() {
    await this.heading('Audit log').waitFor()
  }

  async lookupOrder(orderId) {
    await safeFill(this.byTestId('audit-order-id'), orderId, 'audit-order-id')
    await safeClick(this.byTestId('audit-lookup-order'), 'audit-lookup-order')
    await expect(this.page.locator('[data-testid^="audit-order-entry-"]').first()).toBeVisible()
  }

  orderEntries() {
    return this.page.locator('[data-testid^="audit-order-entry-"]')
  }

  /** Newest first. role: CUSTOMER | STAFF | ADMIN. Leave a filter out to include everyone. */
  async loadUserActions({ userId = '', role = '' } = {}) {
    await safeFill(this.byTestId('audit-user-id'), userId, 'audit-user-id')
    await safeSelect(this.byTestId('audit-role-filter'), role, 'audit-role-filter')
    await safeClick(this.byTestId('audit-load-user-actions'), 'audit-load-user-actions')
  }

  async showOlderActions() {
    await safeClick(this.byTestId('audit-actions-older'), 'audit-actions-older')
  }

  async showNewerActions() {
    await safeClick(this.byTestId('audit-actions-newer'), 'audit-actions-newer')
  }

  get actionsPage() {
    return this.byTestId('audit-actions-page')
  }

  get userActions() {
    return this.page.locator('[data-testid^="audit-user-action-"]')
  }
}

module.exports = { AuditPage }
