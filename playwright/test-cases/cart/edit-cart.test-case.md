# Edit the cart

A customer can change what is in the cart and check it is in stock.

| | |
|---|---|
| **Script** | [`tests/cart/edit-cart.spec.js`](../../tests/cart/edit-cart.spec.js) |
| **Role** | Customer |
| **Before you start** | The cart holds 2 of a product at MYR 12.34. Cart & checkout is open. |

## TC-CART-05 change a quantity

**Steps**

1. Change the quantity to 3

**Expected result**

- The line total and subtotal change from 24.68 to 37.02

## TC-CART-06 remove an item

**Steps**

1. Click Remove on the item

**Expected result**

- The cart is empty

## TC-CART-07 clear the cart

**Steps**

1. Click Clear cart

**Expected result**

- The cart is empty

## TC-CART-08 check stock: enough, then not enough

**Steps**

1. Click Validate stock
2. An admin lowers the stock to 1
3. Click Validate stock again

**Expected result**

- First: all items are in stock
- Then: a warning says 2 requested, 1 available
