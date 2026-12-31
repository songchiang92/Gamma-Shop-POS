const { test, expect } = require('../../utils/fixtures')
const { ProductsPage } = require('../../pages/ProductsPage')
const { ShopPage } = require('../../pages/ShopPage')
const { adminSession, createCategory, createProduct, req, uid } = require('../../utils/apiClient')

test.describe('Product categories', () => {
  let admin, products
  test.beforeEach(async ({ page, shot }) => {
    admin = await adminSession()
    products = new ProductsPage(page, shot)
  })

  test('TC-CATEGORIES-01 add a category and put a product in it', async ({ openAs, change }) => {
    const product = await createProduct(admin.token)
    const name = `Category ${uid()}`
    await openAs(admin)
    await products.navTo('products', 'Products')
    await change('add category', () => products.addCategory(name))
    await products.manage(product.id)
    await change('choose category', async () => {
      await products.chooseCategory(name)
      await products.edit({})
      await expect(products.row(product.id)).toContainText(name)
    })
  })

  test('TC-CATEGORIES-02 rename and delete a category', async ({ openAs, change }) => {
    const category = await createCategory(admin.token)
    const product = await createProduct(admin.token, { categoryId: category.id })
    const renamed = `Renamed ${uid()}`
    await openAs(admin)
    await products.navTo('products', 'Products')
    await change('rename category', async () => {
      await products.renameCategory(category.id, renamed)
      await expect(products.row(product.id)).toContainText(renamed)
    })
    await change('delete category', () => products.deleteCategory(category.id))
    await expect(products.row(product.id)).not.toContainText(renamed)
    expect((await req(`/api/products/${product.id}`)).categoryId).toBeNull()
  })

  test('TC-CATEGORIES-03 a category name can only be used once', async ({ openAs }) => {
    const category = await createCategory(admin.token)
    await openAs(admin)
    await products.navTo('products', 'Products')
    await products.submitCategory(category.name.toUpperCase())
    await expect(products.categoryError).toContainText('already exists')
  })

  test('TC-CATEGORIES-04 filter the shop by category and search together', async ({ page, shot, openAs, change }) => {
    const category = await createCategory(admin.token)
    const inside = await createProduct(admin.token, { categoryId: category.id })
    const other = await createProduct(admin.token, { categoryId: category.id })
    const outside = await createProduct(admin.token)
    const shop = new ShopPage(page, shot)
    await openAs()
    await change('category filter', async () => {
      await shop.chooseCategory(category.name)
      await shop.apply()
      await expect(shop.card(inside.id)).toContainText(category.name)
      await expect(shop.card(other.id)).toBeVisible()
      await expect(shop.card(outside.id)).toHaveCount(0)
    })
    await shop.search(inside.name)
    await expect(shop.card(other.id)).toHaveCount(0)
    await expect(shop.card(inside.id)).toBeVisible()
  })
})
