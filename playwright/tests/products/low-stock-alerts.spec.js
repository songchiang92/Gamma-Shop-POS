const { test, expect } = require('../../utils/fixtures')
const { ProductsPage } = require('../../pages/ProductsPage')
const { ProfilePage } = require('../../pages/ProfilePage')
const { adminSession, createProduct, customerWithCart, checkout, payOrder, req } = require('../../utils/apiClient')

test.describe('Low-stock alerts', () => {
  let admin
  test.beforeEach(async () => { admin = await adminSession() })
  const alertsFor = async (product) =>
    (await req('/api/notifications', { token: admin.token })).filter((n) => n.subject === `Low stock: ${product.sku}`)

  test('TC-PRODUCTS-08 admins are alerted when an order makes stock low', async ({ page, shot, openAs }) => {
    const { customer, product } = await customerWithCart(15) // 20 in stock, alert at 5
    expect(await alertsFor(product)).toHaveLength(0)
    const order = await checkout(customer.token)
    await payOrder(customer.token, order.id)

    const products = new ProductsPage(page, shot)
    await openAs(admin)
    await products.navTo('products', 'Products')
    await expect(products.row(product.id)).toContainText('Low stock')
    const profile = new ProfilePage(page, shot)
    await profile.navTo('profile', 'Profile & notifications')
    await expect((await profile.notifications()).filter({ hasText: product.sku })).toContainText('has 5 left')
  })

  test('TC-PRODUCTS-09 change the alert level of a product', async ({ page, shot, openAs, change }) => {
    const product = await createProduct(admin.token)
    const products = new ProductsPage(page, shot)
    await openAs(admin)
    await products.navTo('products', 'Products')
    await products.manage(product.id)
    await change('alert level', async () => {
      await products.edit({ 'low-stock': 25 })
      await expect(products.row(product.id)).toContainText('Low stock')
    })
    expect(await alertsFor(product)).toHaveLength(1)
  })

  test('TC-PRODUCTS-10 one alert each time stock becomes low', async () => {
    const product = await createProduct(admin.token)
    const setStock = (quantity) =>
      req(`/api/admin/products/${product.id}/slot`, { method: 'PATCH', token: admin.token, body: { quantity } })
    await setStock(5)
    await setStock(3) // still low: no second alert
    expect(await alertsFor(product)).toHaveLength(1)
    await setStock(20)
    await setStock(0)
    expect(await alertsFor(product)).toHaveLength(2)
  })
})
