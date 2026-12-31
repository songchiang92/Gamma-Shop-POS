# Product reviews

Customers rate products they received.

| | |
|---|---|
| **Script** | [`tests/reviews/product-reviews.spec.js`](../../tests/reviews/product-reviews.spec.js) |
| **Role** | Customer, visitor, admin |
| **Before you start** | Each test creates its own customer, product and order. |

## TC-REVIEWS-01 write, change and delete a review

**Steps**

1. As a customer with a completed order, open the product's details popup
2. Post a review with rating 4
3. Change it to rating 2
4. Delete it

**Expected result**

- The review is shown with only the customer's first name
- The product card shows 4.0, then 2.0, then No reviews yet

## TC-REVIEWS-02 only customers who received the product can review it

**Steps**

1. As a customer whose order is paid but not completed, open the product's popup
2. Send a review directly to the API

**Expected result**

- There is no review form
- The API refuses it

## TC-REVIEWS-03 visitors can read reviews and an admin can remove them

**Steps**

1. Without logging in, open a product that has a review
2. As another customer, try to delete the review
3. As an admin, open the product and delete the review

**Expected result**

- The visitor can read it but not write one
- The other customer is refused
- The admin can delete it

## TC-REVIEWS-04 a rating must be from 1 to 5

**Steps**

1. Send a review with rating 0, then 6

**Expected result**

- Both are refused
