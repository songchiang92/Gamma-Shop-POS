# Manage products

An admin can maintain the catalogue.

| | |
|---|---|
| **Script** | [`tests/products/manage-products.spec.js`](../../tests/products/manage-products.spec.js) |
| **Role** | Admin |
| **Before you start** | Products is open. Except when creating one, the product used was made for the test, with 20 in stock. |

## TC-PRODUCTS-01 create a product

**Steps**

1. Fill in the form: SKU, name, description, price 45.60, stock 7
2. Submit it

**Expected result**

- The product is listed at 45.60

## TC-PRODUCTS-02 edit a product

**Steps**

1. Change the name and price to 99.10 and save

**Expected result**

- The list shows the new name and price

## TC-PRODUCTS-03 a SKU can only be used once

**Steps**

1. Change the SKU to one another product uses and save

**Expected result**

- An error is shown

## TC-PRODUCTS-04 set and add stock

**Steps**

1. Set the stock to 50
2. Restock with 5

**Expected result**

- The stock becomes 50, then 55

## TC-PRODUCTS-05 add, discard and remove photos

**Steps**

1. Choose a photo and click Discard
2. Choose a photo and save
3. Remove that photo and save

**Expected result**

- The discarded photo is not kept
- The saved photo is stored
- After removal the product has no photos

## TC-PRODUCTS-06 delete a product nobody ordered

**Steps**

1. Delete a product that nobody ordered and accept the confirmation

**Expected result**

- The product disappears from the list

## TC-PRODUCTS-07 deleting an ordered product only hides it

**Steps**

1. Delete a product that a customer has ordered

**Expected result**

- The product stays in the list but becomes inactive
