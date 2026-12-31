const { test, expect } = require('../../utils/fixtures')
const { ShopPage } = require('../../pages/ShopPage')
const { CartPage } = require('../../pages/CartPage')
const { adminSession, createProduct } = require('../../utils/apiClient')

test.describe('Browse products', () => {
  let shop, cheap, dear
  test.beforeEach(async ({ page, shot, openAs }) => {
    const { token } = await adminSession()
    cheap = await createProduct(token, { price: '3.21' })
    dear = await createProduct(token, { price: '9876.54', slotQuantity: 0 })
    shop = new ShopPage(page, shot)
    await openAs()
    await shop.waitLoaded()
  })

  test('TC-SHOP-01 search by name', async ({ change }) => {
    await change('search', async () => {
      await shop.search(cheap.name)
      await expect(shop.card(cheap.id)).toBeVisible()
      await expect(shop.card(dear.id)).toHaveCount(0)
    })
    await shop.search('no such product anywhere')
    await expect(shop.noMatches).toBeVisible()
  })

  test('TC-SHOP-02 search by SKU', async () => {
    await shop.search(cheap.sku)
    await expect(shop.card(cheap.id)).toBeVisible()
  })

  test('TC-SHOP-03 filter by price', async ({ change }) => {
    await change('price filter', async () => {
      await shop.filterByPrice({ min: 9000, max: 10000 })
      await expect(shop.card(dear.id)).toContainText('Out of stock')
      await expect(shop.card(cheap.id)).toHaveCount(0)
    })
  })

  test('TC-SHOP-04 hide products that are out of stock', async () => {
    await shop.filterByPrice({ min: 9000, max: 10000, inStockOnly: true })
    await expect(shop.card(dear.id)).toHaveCount(0)
  })

  test('TC-SHOP-05 product details popup adds to the cart', async ({ page, shot }) => {
    await shop.search(cheap.name)
    await shop.openProductModal(cheap.id)
    await expect(shop.popup).toContainText(cheap.sku)
    await shot('details popup')
    await shop.addToCartFromModal(cheap.id)
    await shop.goToCart()
    await expect(new CartPage(page, shot).row(cheap.id)).toContainText('3.21')
  })

  test('TC-SHOP-06 an out-of-stock product cannot be added', async () => {
    await shop.search(dear.name)
    await expect(shop.addButton(dear.id)).toBeDisabled()
  })

  test('TC-SHOP-07 switch between light and dark', async ({ change }) => {
    const toggle = shop.themeToggle
    const first = await toggle.innerText()
    await change('theme', () => toggle.click())
    await expect(toggle).not.toHaveText(first)
  })
})
