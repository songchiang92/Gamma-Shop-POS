const { test, expect } = require('../../utils/fixtures')
const { ProductsPage } = require('../../pages/ProductsPage')
const { adminSession, createProduct, paidOrder, req, uid } = require('../../utils/apiClient')

test.describe('Manage products', () => {
  let products, admin
  test.beforeEach(async ({ page, shot, openAs }) => {
    admin = await adminSession()
    products = new ProductsPage(page, shot)
    await openAs(admin)
  })
  const open = () => products.navTo('products', 'Products')
  const openNew = async () => {
    const product = await createProduct(admin.token)
    await open()
    await products.manage(product.id)
    return product
  }

  test('TC-PRODUCTS-01 create a product', async ({ change }) => {
    await open()
    const id = uid()
    const productId = await change('create', () => products.createProduct({
      sku: `E2E-NEW-${id}`, name: `New product ${id}`, description: 'Made in a test', price: '45.60', stock: 7,
    }))
    await expect(products.row(productId)).toContainText('45.60')
  })

  test('TC-PRODUCTS-02 edit a product', async ({ change }) => {
    const product = await openNew()
    await change('edit', async () => {
      await products.edit({ name: `Renamed ${product.id}`, price: '99.10' })
      await expect(products.notice).toContainText('Product updated')
    })
    await expect(products.row(product.id)).toContainText(`Renamed ${product.id}`)
    await expect(products.row(product.id)).toContainText('99.10')
  })

  test('TC-PRODUCTS-03 a SKU can only be used once', async () => {
    const other = await createProduct(admin.token)
    await openNew()
    await products.edit({ sku: other.sku })
    await expect(products.error).toBeVisible()
  })

  test('TC-PRODUCTS-04 set and add stock', async ({ change }) => {
    const product = await openNew() // starts with 20
    const stock = async () => (await req(`/api/products/${product.id}`)).slotQuantity
    await change('set stock', () => products.setStock(50))
    await expect.poll(stock).toBe(50)
    await change('restock', () => products.restock(5))
    await expect.poll(stock).toBe(55)
  })

  test('TC-PRODUCTS-05 add, discard and remove photos', async ({ page, change }) => {
    const product = await openNew()
    const photo = await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 200 } })
    const photos = async () => (await req(`/api/products/${product.id}`)).images

    await products.chooseImage(photo)
    await change('discard photo', () => products.discardImages())
    await expect(products.newPhoto).toHaveCount(0)

    await products.chooseImage(photo)
    await change('save photo', () => products.saveImages())
    const [saved] = await photos()
    expect(saved).toBeTruthy()

    await products.removeImage(saved.id)
    await change('remove photo', () => products.saveImages())
    await expect.poll(async () => (await photos()).length).toBe(0)
  })

  test('TC-PRODUCTS-06 delete a product nobody ordered', async () => {
    const product = await createProduct(admin.token)
    await open()
    await products.deleteProduct(product.id)
  })

  test('TC-PRODUCTS-07 deleting an ordered product only hides it', async ({ change }) => {
    const { product } = await paidOrder()
    await open()
    await change('delete ordered product', async () => {
      await products.tryDelete(product.id)
      await expect.poll(async () => {
        const list = await req('/api/admin/products?page=0&size=200', { token: admin.token })
        return list.content.find((p) => p.id === product.id)?.active
      }).toBe(false)
    })
    await expect(products.row(product.id)).toBeVisible()
  })
})
