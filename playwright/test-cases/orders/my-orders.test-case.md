# My orders

A customer can see and cancel their own orders.

| | |
|---|---|
| **Script** | [`tests/orders/my-orders.spec.js`](../../tests/orders/my-orders.spec.js) |
| **Role** | Customer |
| **Before you start** | The customer has one unpaid order. My orders is open. |

## TC-ORDERS-01 view an order

**Steps**

1. Click Details on the order

**Expected result**

- The order number is listed
- The details show the product

## TC-ORDERS-02 cancel an unpaid order and release its stock

**Steps**

1. Open the order and click Cancel order

**Expected result**

- The order becomes CANCELLED and can no longer be cancelled
- The product's available stock goes back from 19 to 20

## TC-ORDERS-03 the newest order is at the top

**Steps**

1. The customer places a second order
2. Open My orders

**Expected result**

- The second order is listed first
