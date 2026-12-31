const { test, expect } = require('../../utils/fixtures')
const { ShopPage } = require('../../pages/ShopPage')
const api = require('../../utils/apiClient')

test.describe('Product reviews', () => {
  let shop
  test.beforeEach(async ({ page, shot }) => { shop = new ShopPage(page, shot) })
  const openProduct = async (product) => {
    await shop.search(product.name)
    await shop.openProductModal(product.id)
  }

  test('TC-REVIEWS-01 write, change and delete a review', async ({ openAs, change }) => {
    const { customer, product } = await api.orderInStatus('COMPLETED')
    await openAs(customer)
    await openProduct(product)
    await change('post review', async () => {
      await shop.review({ rating: 4, comment: 'Good quality' })
      await expect(shop.reviewList).toContainText(['Good quality'])
    })
    await expect(shop.reviewList.first()).not.toContainText(customer.fullName) // only the first name is public
    await expect(shop.card(product.id)).toContainText('4.0 of 5 (1 review)')
    await change('update review', async () => {
      await shop.review({ rating: 2, comment: 'Broke after a day' })
      await expect(shop.reviewList).toContainText(['Broke after a day'])
    })
    await expect(shop.card(product.id)).toContainText('2.0 of 5 (1 review)')
    await change('delete review', () => shop.deleteReview())
    await expect(shop.card(product.id)).toContainText('No reviews yet')
  })

  test('TC-REVIEWS-02 only customers who received the product can review it', async ({ openAs }) => {
    const { customer, product } = await api.paidOrder() // paid, not completed
    await openAs(customer)
    await openProduct(product)
    await expect(shop.reviewForm).toHaveCount(0)
    const { status } = await api.raw(`/api/reviews/products/${product.id}`, {
      method: 'PUT', token: customer.token, body: { rating: 5 },
    })
    expect(status).toBe(403)
  })

  test('TC-REVIEWS-03 visitors can read reviews and an admin can remove them', async ({ openAs, change, page }) => {
    const { customer, product } = await api.orderInStatus('COMPLETED')
    const review = await api.writeReview(customer.token, product.id, { rating: 1, comment: 'Rude words' })
    await openAs()
    await openProduct(product)
    await expect(shop.reviewList).toContainText(['Rude words'])
    await expect(shop.reviewForm).toHaveCount(0)
    await page.reload()

    const stranger = await api.registerCustomer()
    const { status } = await api.raw(`/api/reviews/${review.id}`, { method: 'DELETE', token: stranger.token })
    expect(status).toBe(403)

    await openAs(await api.adminSession())
    await openProduct(product)
    await change('admin deletes review', () => shop.deleteReview())
    await expect(shop.reviews).toContainText('No reviews yet')
  })

  test('TC-REVIEWS-04 a rating must be from 1 to 5', async () => {
    const { customer, product } = await api.orderInStatus('COMPLETED')
    for (const rating of [0, 6]) {
      const { status } = await api.raw(`/api/reviews/products/${product.id}`, {
        method: 'PUT', token: customer.token, body: { rating },
      })
      expect(status, `rating ${rating}`).toBe(400)
    }
  })
})
