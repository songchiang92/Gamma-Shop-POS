# Low-stock alerts

Admins get one notification when a product falls to its alert level.

| | |
|---|---|
| **Script** | [`tests/products/low-stock-alerts.spec.js`](../../tests/products/low-stock-alerts.spec.js) |
| **Role** | Admin |
| **Before you start** | Each test creates its own product with 20 in stock and alert level 5. |

## TC-PRODUCTS-08 admins are alerted when an order makes stock low

**Steps**

1. As a customer, order and pay for 15 of the product
2. As an admin, open Products, then Profile & notifications

**Expected result**

- The product has a Low stock badge
- A notification says it has 5 left

## TC-PRODUCTS-09 change the alert level of a product

**Steps**

1. On Products, click Manage
2. Set Low-stock alert at to 25 and save

**Expected result**

- The product has a Low stock badge
- There is one notification for it

## TC-PRODUCTS-10 one alert each time stock becomes low

**Steps**

1. Set the stock to 5, then 3
2. Set it to 20, then 0

**Expected result**

- There is one notification after the first step, because it was already low
- There are two after the second step
