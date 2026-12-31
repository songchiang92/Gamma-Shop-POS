const { test, expect } = require('../../utils/fixtures')
const { AuditPage } = require('../../pages/AuditPage')
const { staffSession, orderInStatus } = require('../../utils/apiClient')

test.describe('Audit log', () => {
  let audit, seeded
  test.beforeEach(async ({ page, shot, openAs }) => {
    seeded = await orderInStatus('PACKED')
    audit = new AuditPage(page, shot)
    await openAs(await staffSession())
    await audit.navTo('audit', 'Audit log')
  })

  test('TC-AUDIT-01 look up the history of an order', async ({ change }) => {
    await change('order history', () => audit.lookupOrder(seeded.order.id))
    for (const status of ['PAID', 'PROCESSING', 'PACKED']) {
      await expect(audit.orderEntries().filter({ hasText: status }).first()).toBeVisible()
    }
  })

  test('TC-AUDIT-02 list the actions of one user', async ({ change }) => {
    await change('user actions', async () => {
      await audit.loadUserActions(seeded.customer.user.id)
      await expect(audit.userActions.first()).toBeVisible()
    })
  })
})
