/**
 * Does every action once through the API and checks that it is in the action log, with who did it
 * and what it was about. Viewing pages is not an action. There are no screenshots.
 */
const { test, expect } = require('@playwright/test')
const api = require('../../utils/apiClient')

const post = (path, token, body) => api.req(path, { method: 'POST', token, body })

/** Checks that the log has each [action, text in the details] for this user. */
async function expectLogged(user, expected) {
  const { token } = await api.adminSession()
  const log = await api.req(`/api/admin/audit/user-actions?userId=${user.id}&size=500`, { token })
  const missing = expected.filter(
    ([action, text]) => !log.content.some((e) => e.action === action && e.details.includes(text)),
  )
  expect(missing, 'actions missing from the log').toEqual([])
  for (const entry of log.content) expect(entry).toMatchObject({ userEmail: user.email, userRole: user.role })
}

test('TC-AUDIT-07 every customer action is recorded', async () => {
  const { customer, product } = await api.customerWithCart(1)
  const { token } = customer
  await api.req(`/api/cart/items/${product.id}`, { method: 'PUT', token, body: { quantity: 3 } })
  await api.req(`/api/cart/items/${product.id}`, { method: 'DELETE', token })
  await api.addToCart(token, product.id, 4)
  await api.req('/api/cart', { method: 'DELETE', token })
  const guestToken = await api.guestSession()
  await api.req('/api/cart/items', { method: 'POST', guestToken, body: { productId: product.id, quantity: 1 } })
  await api.req('/api/cart/merge', { method: 'POST', token, guestToken })
  await api.req('/api/users/me', { method: 'PUT', token, body: { fullName: 'New Name', phone: '0111111111' } })

  const order = await api.checkout(token)
  await api.payOrder(token, order.id, 'fail')
  const retry = await post(`/api/payments/retry/${order.id}`, token)
  await post(`/api/mock-gateway/pay/${retry.intentId}/complete?outcome=success`)
  await api.requestRefund(token, order.id, 'Too small')
  await api.addToCart(token, product.id)
  const cancelled = await api.checkout(token)
  await post(`/api/orders/${cancelled.id}/cancel`, token)

  const { devResetToken } = await post('/api/auth/forgot-password', undefined, { email: customer.email })
  const reset = []
  if (devResetToken) {
    await post('/api/auth/reset-password', undefined, { token: devResetToken, newPassword: 'NewPassword123!' })
    reset.push(['RESET_PASSWORD', 'Password changed'])
  }
  await api.login(customer.email, devResetToken ? 'NewPassword123!' : customer.password)
  await post('/api/auth/logout', token)

  await expectLogged(customer.user, [
    ['REGISTER', ''],
    ['ADD_TO_CART', `4 x ${product.name}`],
    ['UPDATE_CART', 'quantity from 1 to 3'],
    ['REMOVE_FROM_CART', product.name],
    ['CLEAR_CART', ''],
    ['MERGE_GUEST_CART', '1 item'],
    ['UPDATE_PROFILE', 'name, phone'],
    ['ORDER_CREATED', order.orderNumber],
    ['START_PAYMENT', order.orderNumber],
    ['PAYMENT_FAILED', order.orderNumber],
    ['RETRY_PAYMENT', order.orderNumber],
    ['PAYMENT_SUCCESS', order.orderNumber],
    ['REFUND_REQUESTED', 'Too small'],
    ['ORDER_CANCELLED', cancelled.orderNumber],
    ['REQUEST_PASSWORD_RESET', ''],
    ...reset,
    ['LOGIN', ''],
    ['LOGOUT', ''],
  ])

  const buyer = await api.orderInStatus('COMPLETED')
  const review = await api.writeReview(buyer.customer.token, buyer.product.id, { rating: 5 })
  await api.writeReview(buyer.customer.token, buyer.product.id, { rating: 3 })
  await api.req(`/api/reviews/${review.id}`, { method: 'DELETE', token: buyer.customer.token })
  await expectLogged(buyer.customer.user, [
    ['WRITE_REVIEW', `${buyer.product.name}: 5 of 5`],
    ['UPDATE_REVIEW', 'rating from 5 to 3'],
    ['DELETE_REVIEW', buyer.product.name],
  ])
})

test('TC-AUDIT-08 every staff action is recorded', async () => {
  const staff = await api.staffSession()
  const { token } = staff
  const { order } = await api.paidOrder()
  const { order: unpaid } = await api.pendingOrder()
  const at = `/api/admin/orders/${order.id}`

  await post(`${at}/assign`, token, { staffId: staff.user.id })
  await api.setOrderStatus(token, order.id, 'PROCESSING')
  await api.req(`${at}/address`, { method: 'PATCH', token, body: { shippingAddress: '9 New Road', shippingCity: 'Ipoh' } })
  await post(`${at}/notes`, token, { note: 'Fragile' })
  await post(`${at}/packed`, token)
  await api.req(`${at}/invoice`, { token })
  await post(`/api/admin/orders/${unpaid.id}/cancel`, token)

  const label = `Audit van ${api.uid()}`
  const van = await api.createVan(token, label, 5)
  await api.loadVan(token, van.id, order.id)
  await api.req(`/api/admin/shipments/${van.id}/orders/${order.id}`, { method: 'DELETE', token })
  await api.req(`/api/admin/shipments/${van.id}/capacity`, { method: 'PATCH', token, body: { capacity: 8 } })
  await api.loadVan(token, van.id, order.id)
  await post(`/api/admin/shipments/${van.id}/dispatch`, token)
  await post(`${at}/completed`, token)
  const spare = await api.createVan(token, `${label} spare`)
  await api.req(`/api/admin/shipments/${spare.id}`, { method: 'DELETE', token })

  await expectLogged(staff.user, [
    ['LOGIN', ''],
    ['ASSIGNED_TO_STAFF', order.orderNumber],
    ['STATUS_PROCESSING', `${order.orderNumber} from PAID to PROCESSING`],
    ['SHIPPING_ADDRESS_UPDATED', order.orderNumber],
    ['NOTE_ADDED', order.orderNumber],
    ['STATUS_PACKED', order.orderNumber],
    ['DOWNLOAD_INVOICE', `${order.id}`],
    ['ORDER_CANCELLED', unpaid.orderNumber],
    ['CREATE_VAN', `${label}, capacity 5`],
    ['LOAD_VAN', order.orderNumber],
    ['UNLOAD_VAN', order.orderNumber],
    ['CHANGE_VAN_CAPACITY', `${label}: capacity from 5 to 8`],
    ['DISPATCH_VAN', `${label} with 1 order`],
    ['STATUS_SHIPPED', order.orderNumber],
    ['STATUS_COMPLETED', order.orderNumber],
    ['CANCEL_VAN', `${label} spare`],
  ])
})

test('TC-AUDIT-09 every admin action is recorded', async () => {
  const admin = await api.adminSession()
  const { token } = admin
  const product = await api.createProduct(token)
  const at = `/api/admin/products/${product.id}`
  const { sku, name, description } = product
  await api.req(at, { method: 'PUT', token, body: { sku, name, description, price: '15.00', slotQuantity: 20 } })
  await api.req(`${at}/slot`, { method: 'PATCH', token, body: { quantity: 30 } })
  await post(`${at}/reslot`, token, { quantity: 5 })
  const form = new FormData()
  form.set('file', new Blob(['test'], { type: 'image/png' }), 'photo.png')
  const upload = await fetch(`${api.API}${at}/images`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form })
  const image = await upload.json()
  await api.req(`${at}/images/order`, { method: 'PUT', token, body: { imageIds: [image.id] } })
  await api.req(`${at}/images/${image.id}`, { method: 'DELETE', token })

  const promo = await api.createPromotion(token, { code: `AUD${api.uid().slice(-9)}` })
  const promoAt = `/api/admin/promotions/${promo.id}`
  await api.req(promoAt, { method: 'PUT', token, body: { code: promo.code, name: promo.name, discountType: 'PERCENTAGE', discountValue: '20' } })
  await post(`${promoAt}/products/${product.id}`, token)
  await api.req(`${promoAt}/products/${product.id}`, { method: 'DELETE', token })
  await post(`${promoAt}/notify`, token)
  await api.req(promoAt, { method: 'DELETE', token })
  await api.req(at, { method: 'DELETE', token })

  const category = await api.createCategory(token)
  const renamed = `${category.name} renamed`
  await api.req(`/api/admin/categories/${category.id}`, { method: 'PUT', token, body: { name: renamed } })
  await api.req(`/api/admin/categories/${category.id}`, { method: 'DELETE', token })

  const approved = await api.refundRequestedOrder()
  await post(`/api/admin/refunds/${approved.refund.id}/approve`, token, {})
  const rejected = await api.refundRequestedOrder()
  await post(`/api/admin/refunds/${rejected.refund.id}/reject`, token, { note: 'Used' })
  const customer = await api.registerCustomer()
  await post(`/api/admin/users/${customer.user.id}/disable`, token)
  await api.req('/api/admin/payments/reconcile', { token })
  await api.req('/api/admin/reports/sales/monthly?year=2026&format=csv', { token })
  await api.req('/api/admin/reports/sales/monthly?year=2026&format=pdf', { token })

  await expectLogged(admin.user, [
    ['LOGIN', ''],
    ['CREATE_PRODUCT', product.sku],
    ['UPDATE_PRODUCT', `(${product.sku}): price from 12.34 to 15.00`],
    ['SET_STOCK', `(${product.sku}): stock from 20 to 30`],
    ['RESTOCK', `(${product.sku}): added 5, now 35`],
    ['UPLOAD_PRODUCT_IMAGE', product.name],
    ['REORDER_PRODUCT_IMAGES', `${product.id}`],
    ['DELETE_PRODUCT_IMAGE', product.name],
    ['CREATE_PROMOTION', promo.code],
    ['UPDATE_PROMOTION', `${promo.code}: discount from 10.00 to 20`],
    ['ADD_PROMOTION_PRODUCT', `${promo.code}: ${product.name}`],
    ['REMOVE_PROMOTION_PRODUCT', promo.code],
    ['NOTIFY_PROMOTION', promo.code],
    ['DELETE_PROMOTION', promo.code],
    ['DELETE_PRODUCT', product.sku],
    ['CREATE_CATEGORY', category.name],
    ['RENAME_CATEGORY', renamed],
    ['DELETE_CATEGORY', renamed],
    ['ORDER_REFUNDED', approved.order.orderNumber],
    ['REFUND_REJECTED', rejected.order.orderNumber],
    ['DISABLE_ACCOUNT', customer.email],
    ['RECONCILE_PAYMENTS', 'Consistent'],
    ['EXPORT_REPORT', 'Monthly Sales Report 2026 as CSV'],
    ['EXPORT_REPORT', 'Monthly Sales Report 2026 as PDF'],
  ])
})

test('TC-AUDIT-10 guest actions and account deletion are recorded', async () => {
  const { token } = await api.adminSession()
  const product = await api.createProduct(token)
  const guestToken = await api.guestSession()
  await api.req('/api/cart/items', { method: 'POST', guestToken, body: { productId: product.id, quantity: 2 } })
  const customer = await api.registerCustomer()
  await api.req('/api/users/me', { method: 'DELETE', token: customer.token })

  const log = await api.req('/api/admin/audit/user-actions?size=500', { token })
  const find = (action, text) => log.content.find((e) => e.action === action && e.details.includes(text))
  expect(find('START_GUEST_SESSION', 'Guest')).toBeTruthy()
  expect(find('ADD_TO_CART', `Guest: 2 x ${product.name}`)).toMatchObject({ userId: null, userEmail: null })
  expect(find('DELETE_ACCOUNT', `#${customer.user.id} deleted`)).toBeTruthy()
})

test('TC-AUDIT-11 an action that fails is not recorded', async () => {
  const { customer, product } = await api.customerWithCart(1)
  const { status } = await api.raw('/api/cart/items', {
    method: 'POST', token: customer.token, body: { productId: product.id, quantity: 9999 },
  })
  expect(status).toBe(400)
  const { token } = await api.adminSession()
  const log = await api.req(`/api/admin/audit/user-actions?userId=${customer.user.id}`, { token })
  expect(log.content.map((e) => e.action)).toEqual(['ADD_TO_CART', 'REGISTER'])
})
