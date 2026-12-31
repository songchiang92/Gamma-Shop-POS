const { test, expect } = require('../../utils/fixtures')
const { OrdersPage } = require('../../pages/OrdersPage')
const { RefundsPage } = require('../../pages/RefundsPage')
const { adminSession, paidOrder, refundRequestedOrder, getOrder, req } = require('../../utils/apiClient')

test.describe('Refunds', () => {
  test('TC-REFUNDS-01 a customer asks for a refund', async ({ page, shot, openAs, change }) => {
    const { customer, order } = await paidOrder()
    const orders = new OrdersPage(page, shot)
    await openAs(customer)
    await orders.navTo('orders', 'My orders')
    await orders.openDetails(order.id)
    await change('refund request', () => orders.requestRefund(order.id, 'Wrong size'))
    await expect(orders.refundRows).toContainText('Wrong size')
    await expect(orders.refundRows).toContainText('PENDING')
  })

  for (const [id, action, status, orderStatus] of [
    ['TC-REFUNDS-02', 'approve', 'APPROVED', 'REFUNDED'],
    ['TC-REFUNDS-03', 'reject', 'REJECTED', 'PAID'],
  ]) {
    test(`${id} an admin can ${action} a refund`, async ({ page, shot, openAs, change }) => {
      const { customer, order, refund } = await refundRequestedOrder()
      const refunds = new RefundsPage(page, shot)
      await openAs(await adminSession())
      await refunds.navTo('refunds', 'Refunds')
      await refunds.filterByStatus('PENDING')
      expect(await refunds.idForEmail(customer.email)).toBe(String(refund.id))
      await change(action, () => refunds[action](refund.id, `Test ${action}`))
      await refunds.filterByStatus(status)
      await expect(refunds.row(refund.id)).toContainText(status)

      expect((await getOrder(customer.token, order.id)).status).toBe(orderStatus)
      const [mine] = await req('/api/refunds', { token: customer.token })
      expect(mine).toMatchObject({ status, reviewNote: `Test ${action}` })
    })
  }
})
