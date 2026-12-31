const { test, expect } = require('../../utils/fixtures')
const { CartPage } = require('../../pages/CartPage')
const { OrdersPage } = require('../../pages/OrdersPage')
const { customerWithCart, adminSession, createPromotion } = require('../../utils/apiClient')

test.describe('Checkout', () => {
  let cart, product
  test.beforeEach(async ({ page, shot, openAs }) => {
    const seeded = await customerWithCart(2) // 2 x 12.34 = 24.68
    product = seeded.product
    cart = new CartPage(page, shot)
    await openAs(seeded.customer)
    await cart.navTo('cart', 'Cart & checkout')
  })

  test('TC-CART-01 apply a promotion and preview the total', async ({ page, change }) => {
    const promo = await createPromotion((await adminSession()).token, { discountType: 'FIXED', discountValue: '4.68' })
    await change('promotion', async () => {
      await cart.applyPromo(promo.code)
      await expect(page.getByText(/estimated discount .*4\.68/)).toBeVisible()
      await cart.previewTotals()
    })
    await expect(cart.preview).toContainText(/Grand total: .*20\.00/)
  })

  test('TC-CART-02 an unknown promotion code is refused', async () => {
    await cart.applyPromo('NOSUCHCODE')
    await expect(cart.error).toBeVisible()
  })

  test('TC-CART-03 an address is required', async () => {
    await cart.placeOrderButton.click()
    await expect(cart.error).toContainText('delivery address')
  })

  test('TC-CART-04 place an order', async ({ page, shot }) => {
    const orders = new OrdersPage(page, shot)
    await cart.fillShipping('10 Jalan Test, 50000', 'Kuala Lumpur')
    await cart.placeOrder()
    const { id } = await orders.firstOrder()
    await orders.openDetails(id)
    await expect(orders.detail(id)).toContainText('PENDING_PAYMENT')
    await expect(orders.detail(id)).toContainText(product.name)
    await expect(orders.detail(id)).toContainText(/Grand total: .*24\.68/)
    await orders.navTo('cart', 'Cart & checkout')
    await expect(cart.emptyMessage).toBeVisible()
  })
})
