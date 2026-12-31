const { test, expect } = require('../../utils/fixtures')
const { AuditPage } = require('../../pages/AuditPage')
const { staffSession, orderInStatus, addToCart, createProduct, adminSession } = require('../../utils/apiClient')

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
      await audit.loadUserActions({ userId: seeded.customer.user.id })
      await expect(audit.userActions.first()).toContainText('PAYMENT_SUCCESS') // newest first
    })
    const all = await audit.userActions.count()
    await expect(audit.userActions.filter({ hasText: seeded.customer.email })).toHaveCount(all)
    await expect(audit.userActions.last()).toContainText('REGISTER')
  })

  for (const [id, role] of [['TC-AUDIT-03', 'CUSTOMER'], ['TC-AUDIT-04', 'STAFF'], ['TC-AUDIT-05', 'ADMIN']]) {
    test(`${id} show only actions by: ${role}`, async ({ change }) => {
      await adminSession() // makes sure there is at least one admin action
      await change('role filter', async () => {
        await audit.loadUserActions({ role })
        await expect(audit.userActions.first()).toContainText(role)
      })
      const all = await audit.userActions.count()
      await expect(audit.userActions.filter({ hasText: role })).toHaveCount(all)
    })
  }

  test('TC-AUDIT-06 page through older actions', async ({ change }) => {
    const { customer } = seeded
    const product = await createProduct((await adminSession()).token, { slotQuantity: 100 })
    for (let i = 0; i < 50; i++) await addToCart(customer.token, product.id)
    await audit.loadUserActions({ userId: customer.user.id })
    await expect(audit.actionsPage).toContainText('Page 1 of 2')
    await change('older', async () => {
      await audit.showOlderActions()
      await expect(audit.actionsPage).toContainText('Page 2 of 2')
    })
    await expect(audit.userActions.last()).toContainText('REGISTER')
    await audit.showNewerActions()
    await expect(audit.actionsPage).toContainText('Page 1 of 2')
  })
})
