# API functions without a screen

Functions that no screen uses, called directly. There are no screenshots.

| | |
|---|---|
| **Script** | [`tests/api-only/endpoints-without-a-screen.spec.js`](../../tests/api-only/endpoints-without-a-screen.spec.js) |
| **Role** | API caller |
| **Before you start** | The API is running. Each test creates its own data. |

## TC-API-01 a guest account can be converted directly

**Steps**

1. Start a guest session and add 3 of a product to its cart
2. Send the guest token and new account details to `POST /api/auth/guest/convert`
3. Get the cart as the new account

**Expected result**

- The new account's cart holds the same 3 items

## TC-API-02 get-or-create a cart

**Steps**

1. As a new customer, call `POST /api/cart` twice

**Expected result**

- Both calls return the same cart

## TC-API-03 mock payment page

**Steps**

1. Start a payment for an unpaid order
2. Get `/api/mock-gateway/pay/{intentId}`

**Expected result**

- The payment page answers for that payment

## TC-API-04 a payment message with a bad signature is refused

**Steps**

1. Start a payment for an unpaid order
2. Send a "payment succeeded" message to `/api/payments/webhook` with a wrong signature

**Expected result**

- The message is refused (401)
- The order stays PENDING_PAYMENT

## TC-API-05 get one van

**Steps**

1. Load an order onto a van
2. Get that van from `/api/admin/shipments/{id}`

**Expected result**

- The van is returned with exactly that order

## TC-API-06 change the order of product photos

**Steps**

1. Upload two photos to a product
2. Send their IDs in reverse to `/images/order`

**Expected result**

- The product returns the photos in the new order

## TC-API-07 customers and signed-out callers cannot use admin functions

**Steps**

1. Call the admin orders, products and users lists as a customer
2. Call them again signed out

**Expected result**

- As a customer: refused (403)
- Signed out: refused (401)

## TC-API-08 list and search products directly

**Steps**

1. Create a product
2. Ask the API for a list of one product
3. Search the API for the product's SKU

**Expected result**

- The list has one product
- The search finds only that product

## TC-API-09 staff cannot change categories

**Steps**

1. As staff, ask the API to add a category

**Expected result**

- The request is refused
