const { test, expect } = require('../../utils/fixtures')
const { OrdersPage } = require('../../pages/OrdersPage')
const { registerCustomer, adminSession, req } = require('../../utils/apiClient')

test.describe('Session', () => {
  test('TC-AUTH-10 an expired access token is renewed without logging in again', async ({ page, shot, openAs }) => {
    const customer = await registerCustomer()
    const orders = new OrdersPage(page, shot)
    let renewals = 0
    page.on('request', (r) => { if (r.url().endsWith('/api/auth/refresh')) renewals += 1 })
    await openAs({ token: 'expired', refreshToken: customer.refreshToken })
    await expect(orders.userName).toHaveText(customer.fullName)
    expect(renewals).toBe(1)
    await orders.navTo('orders', 'My orders')
    await expect(orders.emptyMessage).toBeVisible()
  })

  test('TC-AUTH-11 a disabled account is signed out on its next action', async ({ page, shot, openAs }) => {
    const customer = await registerCustomer()
    const orders = new OrdersPage(page, shot)
    await openAs(customer)
    await expect(orders.userName).toBeVisible()
    await shot('before account is disabled')
    await req(`/api/admin/users/${customer.user.id}/disable`, { method: 'POST', token: (await adminSession()).token })
    await orders.navLink('orders').click()
    await expect(orders.loginButton).toBeVisible()
  })
})
