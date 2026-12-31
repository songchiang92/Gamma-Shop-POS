# Browse and search products

Anyone can find products and see their details.

| | |
|---|---|
| **Script** | [`tests/shop/browse-and-search-products.spec.js`](../../tests/shop/browse-and-search-products.spec.js) |
| **Role** | Signed-out visitor |
| **Before you start** | Two products exist: one at MYR 3.21 in stock, one at MYR 9876.54 out of stock. Browse products is open. |

## TC-SHOP-01 search by name

**Steps**

1. Search for the cheap product's name
2. Search for text that matches nothing

**Expected result**

- Only the cheap product of the two is shown
- Then "No products match." is shown

## TC-SHOP-02 search by SKU

**Steps**

1. Search for the cheap product's SKU

**Expected result**

- The cheap product is shown

## TC-SHOP-03 filter by price

**Steps**

1. Filter by price from 9000 to 10000

**Expected result**

- The expensive product is shown, marked Out of stock
- The cheap product is not

## TC-SHOP-04 hide products that are out of stock

**Steps**

1. Filter by price from 9000 to 10000 and tick the in-stock filter

**Expected result**

- The expensive product is hidden

## TC-SHOP-05 product details popup adds to the cart

**Steps**

1. Open the cheap product's details
2. Click Add to cart in the popup
3. Go to the cart

**Expected result**

- The popup shows the SKU
- The cart holds the product at 3.21

## TC-SHOP-06 an out-of-stock product cannot be added

**Steps**

1. Search for the out-of-stock product

**Expected result**

- Its Add to cart button is disabled

## TC-SHOP-07 switch between light and dark

**Steps**

1. Click the light/dark button

**Expected result**

- The appearance changes and the button offers the other mode
