const { test, expect } = require('../../utils/fixtures')
const { BasePage } = require('../../pages/BasePage')
const { AccessControlPage } = require('../../pages/AccessControlPage')
const { AuthPage } = require('../../pages/AuthPage')
const { adminSession, staffSession, registerCustomer } = require('../../utils/apiClient')

const EVERYONE = ['shop', 'cart']
const CUSTOMER = [...EVERYONE, 'orders', 'profile']
const STAFF = [...CUSTOMER, 'queue', 'shipments', 'audit']
const ADMIN = [...STAFF, 'dashboard', 'access', 'products', 'promotions', 'payments', 'refunds', 'reports']

test.describe('Access control', () => {
  for (const [id, role, session, expected] of [
    ['TC-ACCESS-01', 'signed out', async () => undefined, EVERYONE],
    ['TC-ACCESS-02', 'customer', registerCustomer, CUSTOMER],
    ['TC-ACCESS-03', 'staff', staffSession, STAFF],
    ['TC-ACCESS-04', 'admin', adminSession, ADMIN],
  ]) {
    test(`${id} menu for: ${role}`, async ({ page, shot, openAs }) => {
      const screen = new BasePage(page, shot)
      await openAs(await session())
      if (role !== 'signed out') await expect(screen.userRole).toBeVisible()
      expect(await screen.menu()).toEqual(expected)
    })
  }

  test('TC-ACCESS-05 an admin disables an account', async ({ page, shot, openAs }) => {
    const customer = await registerCustomer()
    const access = new AccessControlPage(page, shot)
    await openAs(await adminSession())
    await access.navTo('access', 'Access control')
    await expect(access.matrix).toBeVisible()
    const id = await access.idForEmail(customer.email)
    await access.disableUser(id)
    await access.logout()
    const auth = new AuthPage(page, shot)
    await auth.tryLogin(customer.email, customer.password)
    await expect(auth.error).toBeVisible()
  })
})
