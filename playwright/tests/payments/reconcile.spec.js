const { test, expect } = require('../../utils/fixtures')
const { PaymentsPage } = require('../../pages/PaymentsPage')
const { adminSession, paidOrder } = require('../../utils/apiClient')

test('TC-PAYMENTS-03 reconcile payments with orders', async ({ page, shot, openAs, change }) => {
  const { order } = await paidOrder()
  const payments = new PaymentsPage(page, shot)
  await openAs(await adminSession())
  await payments.navTo('payments', 'Payments')
  await change('reconcile', () => payments.reconcile())
  await expect(payments.result).toContainText('match')
  // the order just paid must not be reported as a mismatch
  await expect(payments.result).not.toContainText(order.orderNumber)
})
