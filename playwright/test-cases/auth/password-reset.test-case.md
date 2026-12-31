# Reset a password

A forgotten password can be replaced, and unknown emails get no reset token.

| | |
|---|---|
| **Script** | [`tests/auth/password-reset.spec.js`](../../tests/auth/password-reset.spec.js) |
| **Role** | Customer |
| **Before you start** | The login page is open. The API runs with `EXPOSE_RESET_TOKEN=true`, otherwise the first test is skipped. |

## TC-AUTH-08 set a new password and log in with it

**Steps**

1. Open Forgot password and request a reset
2. Enter a new password and submit
3. Try to log in with the old password
4. Log in with the new password

**Expected result**

- The password is updated
- The old password is refused
- The new password works

## TC-AUTH-09 an unknown email gets no reset token

**Steps**

1. Request a reset for an email that has no account

**Expected result**

- A message is shown, but no reset token is given
