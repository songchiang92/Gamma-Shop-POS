# Guest cart kept after registering

Someone can shop without an account and keep their cart when they register.

| | |
|---|---|
| **Script** | [`tests/auth/guest-cart-to-account.spec.js`](../../tests/auth/guest-cart-to-account.spec.js) |
| **Role** | Guest |
| **Before you start** | The shop has at least one product in stock. |

## TC-AUTH-01 a guest fills a cart, registers, and keeps the cart

**Steps**

1. Choose Continue as guest
2. Add 2 of the first product to the cart
3. Go to the cart
4. Click Log in / Register to check out
5. Register a new account
6. Go to the cart

**Expected result**

- As a guest, the cart shows the product but no Place order button
- After registering, the cart still holds 2 of it
- Place order is now available
