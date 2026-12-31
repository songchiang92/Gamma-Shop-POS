# Session renewal and disabled accounts

Customers stay logged in when their short-lived token expires, but disabled accounts do not.

| | |
|---|---|
| **Script** | [`tests/auth/session-renewal-and-disabled-account.spec.js`](../../tests/auth/session-renewal-and-disabled-account.spec.js) |
| **Role** | Customer |
| **Before you start** | A new customer exists. |

## TC-AUTH-10 an expired access token is renewed without logging in again

**Steps**

1. Open the shop with an expired access token and a valid refresh token
2. Open My orders

**Expected result**

- The customer is still logged in
- The session was renewed exactly once
- My orders opens normally

## TC-AUTH-11 a disabled account is signed out on its next action

**Steps**

1. Open the shop as a customer
2. An admin disables the account
3. Click My orders

**Expected result**

- The customer is signed out
