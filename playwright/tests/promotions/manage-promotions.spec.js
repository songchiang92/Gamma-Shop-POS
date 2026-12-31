const { test, expect } = require('../../utils/fixtures')
const { PromotionsPage } = require('../../pages/PromotionsPage')
const { adminSession, createPromotion, createProduct, registerCustomer, req, uid } = require('../../utils/apiClient')

test.describe('Manage promotions', () => {
  let promotions, admin
  test.beforeEach(async ({ page, shot, openAs }) => {
    admin = await adminSession()
    promotions = new PromotionsPage(page, shot)
    await openAs(admin)
  })
  const open = () => promotions.navTo('promotions', 'Promotions')
  const openNew = async () => {
    const promo = await createPromotion(admin.token)
    await open()
    await promotions.manage(promo.id)
    return promo
  }

  test('TC-PROMOTIONS-01 create a promotion', async ({ change }) => {
    await open()
    const code = `NEW${uid().slice(-8)}`
    const id = await change('create', () => promotions.createPromotion({ code, name: 'Test sale', discountValue: '15' }))
    await expect(promotions.row(id)).toContainText('15')
  })

  test('TC-PROMOTIONS-02 edit a promotion', async ({ change }) => {
    const promo = await openNew()
    await change('edit', async () => {
      await promotions.edit({ name: `Renamed ${promo.id}`, 'discount-value': '25' })
      await expect(promotions.notice).toContainText('Promotion updated')
    })
    const saved = await req(`/api/admin/promotions/${promo.id}`, { token: admin.token })
    expect(saved.name).toBe(`Renamed ${promo.id}`)
    expect(Number(saved.discountValue)).toBe(25)
  })

  test('TC-PROMOTIONS-03 add a product to a promotion and take it off', async ({ change }) => {
    const product = await createProduct(admin.token)
    const promo = await openNew()
    const codes = async () => (await req(`/api/products/${product.id}`)).promotionCodes
    await change('add product', () => promotions.assignProduct(product.id))
    expect(await codes()).toContain(promo.code)
    await change('remove product', () => promotions.removeProduct(product.id))
    expect(await codes()).not.toContain(promo.code)
  })

  test('TC-PROMOTIONS-04 notify customers', async ({ change }) => {
    const customer = await registerCustomer()
    const promo = await openNew()
    await change('notify', () => promotions.notifyCustomers())
    await expect(promotions.notice).toContainText(/[1-9]\d* recipients/)
    const inbox = await req('/api/notifications', { token: customer.token })
    expect(JSON.stringify(inbox)).toContain(promo.code)
  })

  test('TC-PROMOTIONS-05 delete a promotion', async () => {
    const promo = await createPromotion(admin.token)
    await open()
    await promotions.deletePromotion(promo.id)
  })
})
