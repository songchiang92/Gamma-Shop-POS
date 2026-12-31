const { test, expect } = require('../../utils/fixtures')
const { ProfilePage } = require('../../pages/ProfilePage')
const { AuthPage } = require('../../pages/AuthPage')
const { registerCustomer, paidOrder, adminSession, req, raw } = require('../../utils/apiClient')

test.describe('Profile and notifications', () => {
  test('TC-PROFILE-01 update the profile', async ({ page, shot, openAs, change }) => {
    const profile = new ProfilePage(page, shot)
    await openAs(await registerCustomer())
    await profile.navTo('profile', 'Profile & notifications')
    await change('profile update', () =>
      profile.updateProfile({ fullName: 'Renamed Person', phone: '0199999999', address: '5 New Road', city: 'Ipoh' }))
    await expect(profile.userName).toHaveText('Renamed Person')
    await page.reload()
    await profile.navTo('profile', 'Profile & notifications')
    await expect(profile.address).toHaveValue('5 New Road')
    await expect(profile.city).toHaveValue('Ipoh')
  })

  test('TC-PROFILE-02 read notifications about an order', async ({ page, shot, openAs }) => {
    const { customer, order } = await paidOrder()
    const profile = new ProfilePage(page, shot)
    await openAs(customer)
    await profile.navTo('profile', 'Profile & notifications')
    await expect((await profile.notifications()).filter({ hasText: order.orderNumber }).first()).toBeVisible()
  })

  test('TC-PROFILE-03 deleting an account with orders disables it and keeps the orders', async ({ page, shot, openAs }) => {
    const { customer, order } = await paidOrder()
    const profile = new ProfilePage(page, shot)
    await openAs(customer)
    await profile.navTo('profile', 'Profile & notifications')
    await profile.deleteAccount()
    const auth = new AuthPage(page, shot)
    await auth.tryLogin(customer.email, customer.password)
    await expect(auth.error).toBeVisible()
    const { token } = await adminSession()
    const kept = await req(`/api/admin/orders/${order.id}`, { token })
    expect(kept.userEmail).toBe(customer.email)
  })

  test('TC-PROFILE-04 delete the account', async ({ page, shot, openAs }) => {
    const customer = await registerCustomer()
    const profile = new ProfilePage(page, shot)
    await openAs(customer)
    await profile.navTo('profile', 'Profile & notifications')
    await profile.deleteAccount()
    const auth = new AuthPage(page, shot)
    await auth.tryLogin(customer.email, customer.password)
    await expect(auth.error).toBeVisible()
    const { status } = await raw('/api/auth/refresh', { method: 'POST', body: { refreshToken: customer.refreshToken } })
    expect(status).toBe(401)
  })
})
