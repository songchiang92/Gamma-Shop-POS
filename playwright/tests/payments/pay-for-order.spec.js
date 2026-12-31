const { test, expect } = require('../../utils/fixtures')
const { OrdersPage } = require('../../pages/OrdersPage')
const { pendingOrder } = require('../../utils/apiClient')

test.describe('Pay for an order', () => {
  let orders, id
  test.beforeEach(async ({ page, shot, openAs }) => {
    const { customer, order } = await pendingOrder()
    id = order.id
    orders = new OrdersPage(page, shot)
    await openAs(customer)
    await orders.navTo('orders', 'My orders')
    await orders.openDetails(id)
  })

  test('TC-PAYMENTS-01 payment succeeds', async () => {
    await orders.startPayment(id)
    await orders.simulatePaymentSuccess(id)
    await expect(orders.detail(id)).toContainText('SUCCESS')
    await expect(orders.payButton(id)).toHaveCount(0)
  })

  test('TC-PAYMENTS-02 payment fails, then the retry succeeds', async () => {
    await orders.startPayment(id)
    await orders.simulatePaymentFailure(id)
    await expect(orders.detail(id)).toContainText('FAILED')
    await expect(orders.detail(id)).toContainText('PENDING_PAYMENT')
    await orders.retryPayment(id)
    await orders.simulatePaymentSuccess(id)
    await expect(orders.detail(id)).toContainText('SUCCESS')
  })
})
