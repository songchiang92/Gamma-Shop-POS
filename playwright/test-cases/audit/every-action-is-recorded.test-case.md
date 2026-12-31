# Every action is recorded

Each action is done once, then looked up in the action log with who did it and what it was about.
The actions are done directly through the API, so there are no screenshots.

| | |
|---|---|
| **Script** | [`tests/audit/every-action-is-recorded.spec.js`](../../tests/audit/every-action-is-recorded.spec.js) |
| **Role** | Customer, staff, admin, guest |
| **Before you start** | The API is running. Each test creates its own data. |

## TC-AUDIT-07 every customer action is recorded

**Steps**

1. Register, then add to, change, empty and merge the cart
2. Update the profile
3. Place an order, fail a payment, retry and pay it, then ask for a refund
4. Place another order and cancel it
5. Reset the password, log in and log out
6. As a customer with a completed order, write, change and delete a review

**Expected result**

- Every step is in the log under that customer
- The details name the product or order, and show changes such as "quantity from 1 to 3"

## TC-AUDIT-08 every staff action is recorded

**Steps**

1. Assign a paid order, set it to processing, correct its address, add a note, mark it packed and download the invoice
2. Cancel an unpaid order
3. Create a van, load and unload the order, change the capacity, load it again and dispatch
4. Mark the order completed
5. Create another van and cancel it

**Expected result**

- Every step is in the log under that staff member
- The details name the order or van, and show changes such as "from PAID to PROCESSING"

## TC-AUDIT-09 every admin action is recorded

**Steps**

1. Create, edit, restock and delete a product, and add, reorder and remove its photo
2. Create, edit, assign, announce and delete a promotion
3. Approve one refund and reject another
4. Disable an account
5. Reconcile payments
6. Export a report as CSV and PDF
7. Create, rename and delete a category

**Expected result**

- Every step is in the log under that admin
- The details show what changed, such as "price from 12.34 to 15.00"

## TC-AUDIT-10 guest actions and account deletion are recorded

**Steps**

1. As a guest, add 2 of a product to the cart
2. As a customer without orders, delete the account

**Expected result**

- The guest's action is in the log, marked "Guest"
- The deletion is in the log with the account number

## TC-AUDIT-11 an action that fails is not recorded

**Steps**

1. As a customer, try to add 9999 of a product to the cart

**Expected result**

- The request is refused
- Only the actions that succeeded are in the log
