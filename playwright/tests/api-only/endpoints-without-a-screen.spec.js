/** Functions the API offers that no screen uses. They are called directly, so there are no screenshots. */
const { test, expect } = require('@playwright/test')
const api = require('../../utils/apiClient')

test('TC-API-01 a guest account can be converted directly', async () => {
  const guestToken = await api.guestSession()
  const product = await api.createProduct((await api.adminSession()).token)
  await api.req('/api/cart/items', { method: 'POST', guestToken, body: { productId: product.id, quantity: 3 } })
  const auth = await api.req('/api/auth/guest/convert', {
    method: 'POST',
    body: { guestToken, email: `e2e.guest.${api.uid()}@test.local`, password: 'Password123!', fullName: 'Former Guest' },
  })
  const cart = await api.req('/api/cart', { token: auth.accessToken })
  expect(cart.items).toMatchObject([{ productId: product.id, quantity: 3 }])
})

test('TC-API-02 get-or-create a cart', async () => {
  const { token } = await api.registerCustomer()
  const first = await api.req('/api/cart', { method: 'POST', token })
  const second = await api.req('/api/cart', { method: 'POST', token })
  expect(second.cartId).toBe(first.cartId)
})

test('TC-API-03 mock payment page', async () => {
  const { customer, order } = await api.pendingOrder()
  const intent = await api.req(`/api/payments/intent/${order.id}`, { method: 'POST', token: customer.token })
  expect(await api.req(`/api/mock-gateway/pay/${intent.intentId}`)).toMatchObject({ intentId: intent.intentId })
})

test('TC-API-04 a payment message with a bad signature is refused', async () => {
  const { customer, order } = await api.pendingOrder()
  const intent = await api.req(`/api/payments/intent/${order.id}`, { method: 'POST', token: customer.token })
  const { status } = await api.raw('/api/payments/webhook', {
    method: 'POST',
    headers: { 'X-Signature': 'not-valid' },
    body: { intentId: intent.intentId, status: 'SUCCESS', gatewayRef: 'fake', timestamp: Math.floor(Date.now() / 1000) },
  })
  expect(status).toBe(401)
  expect((await api.getOrder(customer.token, order.id)).status).toBe('PENDING_PAYMENT')
})

test('TC-API-05 get one van', async () => {
  const { van, order, staff } = await api.vanLoadedWithOrder()
  const found = await api.req(`/api/admin/shipments/${van.id}`, { token: staff.token })
  expect(found.orders.map((o) => o.orderId)).toEqual([order.id])
})

test('TC-API-06 change the order of product photos', async () => {
  const { token } = await api.adminSession()
  const product = await api.createProduct(token)
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  const ids = []
  for (const sortOrder of [0, 1]) {
    const form = new FormData()
    form.set('file', new Blob([png], { type: 'image/png' }), `${sortOrder}.png`)
    form.set('sortOrder', String(sortOrder))
    const res = await fetch(`${api.API}/api/admin/products/${product.id}/images`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form,
    })
    expect(res.status).toBe(201)
    ids.push((await res.json()).id)
  }
  const imageIds = ids.slice().reverse()
  await api.req(`/api/admin/products/${product.id}/images/order`, { method: 'PUT', token, body: { imageIds } })
  const saved = await api.req(`/api/products/${product.id}`)
  expect(saved.images.map((i) => i.id)).toEqual(imageIds)
})

test('TC-API-07 customers and signed-out callers cannot use admin functions', async () => {
  const { token } = await api.registerCustomer()
  for (const path of ['/api/admin/orders', '/api/admin/products', '/api/admin/products/low-stock', '/api/admin/users']) {
    expect((await api.raw(path, { token })).status, `${path} as customer`).toBe(403)
    expect((await api.raw(path)).status, `${path} signed out`).toBe(401)
  }
})

test('TC-API-08 list and search products directly', async () => {
  const product = await api.createProduct((await api.adminSession()).token)
  expect((await api.products(1)).length).toBe(1)
  const found = await api.req(`/api/products/search?q=${product.sku}`)
  expect(found.content.map((p) => p.id)).toEqual([product.id])
})

test('TC-API-09 staff cannot change categories', async () => {
  const { token } = await api.staffSession()
  const { status } = await api.raw('/api/admin/categories', { method: 'POST', token, body: { name: 'Not allowed' } })
  expect(status).toBe(403)
})
