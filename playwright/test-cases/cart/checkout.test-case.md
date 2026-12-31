# Check out

A customer can use a promotion, see the total and place an order.

| | |
|---|---|
| **Script** | [`tests/cart/checkout.spec.js`](../../tests/cart/checkout.spec.js) |
| **Role** | Customer |
| **Before you start** | The cart holds 2 of a product at MYR 12.34 (MYR 24.68). Cart & checkout is open. |

## TC-CART-01 apply a promotion and preview the total

**Steps**

1. Enter a promotion code worth MYR 4.68 and click Apply
2. Click Preview totals

**Expected result**

- The estimated discount is 4.68
- The grand total is 20.00

## TC-CART-02 an unknown promotion code is refused

**Steps**

1. Enter a code that does not exist and click Apply

**Expected result**

- An error is shown

## TC-CART-03 an address is required

**Steps**

1. Leave the delivery address empty and click Place order

**Expected result**

- An error asks for a delivery address
- No order is placed

## TC-CART-04 place an order

**Steps**

1. Enter an address and city
2. Click Place order
3. Open the new order
4. Go back to the cart

**Expected result**

- The order is PENDING_PAYMENT, lists the product and totals 24.68
- The cart is empty
