const { test, expect } = require('../../utils/fixtures')
const { CartPage } = require('../../pages/CartPage')
const { customerWithCart, adminSession, req } = require('../../utils/apiClient')

test.describe('Edit the cart', () => {
  let cart, product
  test.beforeEach(async ({ page, shot, openAs }) => {
    const seeded = await customerWithCart(2)
    product = seeded.product // 12.34 each
    cart = new CartPage(page, shot)
    await openAs(seeded.customer)
    await cart.navTo('cart', 'Cart & checkout')
  })

  test('TC-CART-05 change a quantity', async ({ page, change }) => {
    await expect(cart.row(product.id)).toContainText('24.68')
    await change('quantity', async () => {
      await cart.setQuantity(product.id, 3)
      await expect(cart.row(product.id)).toContainText('37.02')
    })
    await expect(page.getByText(/Subtotal: .*37\.02/)).toBeVisible()
  })

  test('TC-CART-06 remove an item', async ({ change }) => {
    await change('remove item', () => cart.removeItem(product.id))
    await expect(cart.emptyMessage).toBeVisible()
  })

  test('TC-CART-07 clear the cart', async ({ change }) => {
    await change('clear cart', () => cart.clear())
  })

  test('TC-CART-08 check stock: enough, then not enough', async ({ change }) => {
    await cart.validateStock()
    await expect(cart.notice).toContainText('All items are in stock')
    await change('stock drops to 1', async () => {
      await req(`/api/admin/products/${product.id}/slot`, {
        method: 'PATCH', token: (await adminSession()).token, body: { quantity: 1 },
      })
      await cart.validateStock()
      await expect(cart.stockIssues).toContainText('requested 2, available 1')
    })
  })
})
