const { test, expect } = require('../../utils/fixtures')
const { OrdersPage } = require('../../pages/OrdersPage')
const { pendingOrder, addToCart, checkout, req } = require('../../utils/apiClient')

test.describe('My orders', () => {
  test('TC-ORDERS-01 view an order', async ({ page, shot, openAs, change }) => {
    const { customer, order, product } = await pendingOrder()
    const orders = new OrdersPage(page, shot)
    await openAs(customer)
    await orders.navTo('orders', 'My orders')
    await expect(orders.row(order.id)).toContainText(order.orderNumber)
    await change('open details', () => orders.openDetails(order.id))
    await expect(orders.detail(order.id)).toContainText(product.name)
  })

  test('TC-ORDERS-02 cancel an unpaid order and release its stock', async ({ page, shot, openAs, change }) => {
    const { customer, order, product } = await pendingOrder()
    const available = async () => (await req(`/api/products/${product.id}`)).availableQuantity
    expect(await available()).toBe(19)
    const orders = new OrdersPage(page, shot)
    await openAs(customer)
    await orders.navTo('orders', 'My orders')
    await orders.openDetails(order.id)
    await change('cancel', async () => {
      await orders.cancelOrder(order.id)
      await expect(orders.detail(order.id)).toContainText('CANCELLED')
    })
    await expect(orders.cancelButton(order.id)).toHaveCount(0)
    expect(await available()).toBe(20)
  })

  test('TC-ORDERS-03 the newest order is at the top', async ({ page, shot, openAs }) => {
    const { customer, product } = await pendingOrder()
    await addToCart(customer.token, product.id)
    const newest = await checkout(customer.token)
    const orders = new OrdersPage(page, shot)
    await openAs(customer)
    await orders.navTo('orders', 'My orders')
    expect((await orders.firstOrder()).number).toBe(newest.orderNumber)
  })
})
