const { test, expect } = require('../../utils/fixtures')
const { AuthPage } = require('../../pages/AuthPage')
const { registerCustomer } = require('../../utils/apiClient')

test.describe('Password reset', () => {
  test('TC-AUTH-08 set a new password and log in with it', async ({ page, shot, change }) => {
    const customer = await registerCustomer()
    const auth = new AuthPage(page, shot)
    await auth.open()
    await auth.requestPasswordReset(customer.email)
    // The token only appears on screen when the API runs with EXPOSE_RESET_TOKEN=true.
    test.skip(!(await auth.resetToken.inputValue()), 'API is not showing reset tokens')

    await change('new password', () => auth.resetPassword('NewPassword123!'))
    await auth.tryLogin(customer.email, customer.password)
    await expect(auth.error).toBeVisible()
    await auth.login(customer.email, 'NewPassword123!')
  })

  test('TC-AUTH-09 an unknown email gets no reset token', async ({ page, shot }) => {
    const auth = new AuthPage(page, shot)
    await auth.open()
    await auth.requestPasswordReset('nobody@test.local')
    await expect(auth.resetToken).toHaveValue('')
  })
})
