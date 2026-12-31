const { test, expect } = require('../../utils/fixtures')
const { ADMIN, STAFF, freshCustomer } = require('../../utils/accounts')
const { AuthPage } = require('../../pages/AuthPage')
const { registerCustomer } = require('../../utils/apiClient')

test.describe('Login and registration', () => {
  test('TC-AUTH-02 register a new customer', async ({ page, shot }) => {
    const auth = new AuthPage(page, shot)
    const customer = freshCustomer()
    await auth.open()
    await auth.register(customer)
    await expect(auth.userName).toHaveText(customer.fullName)
    expect(await auth.currentRole()).toBe('CUSTOMER')
    await expect(auth.heading('Browse products')).toBeVisible()
  })

  test('TC-AUTH-03 an email can only be registered once', async ({ page, shot }) => {
    const existing = await registerCustomer()
    const auth = new AuthPage(page, shot)
    await auth.open()
    await auth.tryRegister({ ...existing, fullName: 'Second Person' })
    await expect(auth.error).toBeVisible()
  })

  for (const [id, role, account, firstPage] of [['TC-AUTH-04', 'STAFF', STAFF, 'Order queue'], ['TC-AUTH-05', 'ADMIN', ADMIN, 'Dashboard']]) {
    test(`${id} ${role} logs in and lands on ${firstPage}`, async ({ page, shot }) => {
      const auth = new AuthPage(page, shot)
      await auth.open()
      await auth.login(account.email, account.password)
      expect(await auth.currentRole()).toBe(role)
      await expect(auth.heading(firstPage)).toBeVisible()
    })
  }

  test('TC-AUTH-06 a wrong password is refused', async ({ page, shot, change }) => {
    const customer = await registerCustomer()
    const auth = new AuthPage(page, shot)
    await auth.open()
    await change('wrong password', async () => {
      await auth.tryLogin(customer.email, 'WrongPassword1!')
      await expect(auth.error).toBeVisible()
    })
    await expect(auth.userName).toHaveCount(0)
  })

  test('TC-AUTH-07 log out ends the session', async ({ page, shot }) => {
    const customer = await registerCustomer()
    const auth = new AuthPage(page, shot)
    await auth.open()
    await auth.login(customer.email, customer.password)
    await auth.logout()
    await page.reload()
    await expect(auth.loginButton).toBeVisible()
    await expect(auth.navLink('orders')).toHaveCount(0)
  })
})
