# Product categories

Admins group products; everyone can filter by category.

| | |
|---|---|
| **Script** | [`tests/categories/product-categories.spec.js`](../../tests/categories/product-categories.spec.js) |
| **Role** | Admin, visitor |
| **Before you start** | Each test creates its own products and categories. |

## TC-CATEGORIES-01 add a category and put a product in it

**Steps**

1. On Products, add a category
2. Click Manage on a product, choose the category and save

**Expected result**

- The product's row shows the category

## TC-CATEGORIES-02 rename and delete a category

**Steps**

1. Rename a category that has a product
2. Delete it and accept the prompt

**Expected result**

- The product shows the new name
- After deleting, the product is still there, without a category

## TC-CATEGORIES-03 a category name can only be used once

**Steps**

1. Add a category with the name of an existing one, in capitals

**Expected result**

- A message says it already exists

## TC-CATEGORIES-04 filter the shop by category and search together

**Steps**

1. Without logging in, choose a category in Browse products and click Apply
2. Also search for one of its products

**Expected result**

- Only products of that category are shown
- Then only the product searched for is shown
