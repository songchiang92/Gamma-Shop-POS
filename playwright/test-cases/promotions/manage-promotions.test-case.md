# Manage promotions

An admin can maintain promotions and tell customers about them.

| | |
|---|---|
| **Script** | [`tests/promotions/manage-promotions.spec.js`](../../tests/promotions/manage-promotions.spec.js) |
| **Role** | Admin |
| **Before you start** | Promotions is open. Except when creating one, the promotion used was made for the test. |

## TC-PROMOTIONS-01 create a promotion

**Steps**

1. Fill in a code, a name and 15 percent off
2. Submit it

**Expected result**

- The promotion is listed with 15

## TC-PROMOTIONS-02 edit a promotion

**Steps**

1. Change the name and set the discount to 25
2. Save

**Expected result**

- The new name and discount are saved

## TC-PROMOTIONS-03 add a product to a promotion and take it off

**Steps**

1. Assign a product to the promotion
2. Remove it again

**Expected result**

- The product carries the code after assigning, and no longer after removing

## TC-PROMOTIONS-04 notify customers

**Steps**

1. Click Notify all customers about this promotion

**Expected result**

- The message says how many customers were notified
- A customer's notifications include the code

## TC-PROMOTIONS-05 delete a promotion

**Steps**

1. Delete the promotion and accept the confirmation

**Expected result**

- The promotion disappears from the list
