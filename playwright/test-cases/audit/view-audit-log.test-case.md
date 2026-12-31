# View the audit log

Staff can see what happened to an order and what a user did.

| | |
|---|---|
| **Script** | [`tests/audit/view-audit-log.spec.js`](../../tests/audit/view-audit-log.spec.js) |
| **Role** | Staff |
| **Before you start** | An order has been paid, processed and packed. Audit log is open. |

## TC-AUDIT-01 look up the history of an order

**Steps**

1. Enter the order ID and click Look up

**Expected result**

- The history shows PAID, PROCESSING and PACKED

## TC-AUDIT-02 list the actions of one user

**Steps**

1. Enter the customer's user ID and click Load

**Expected result**

- Only that customer's actions are listed, with their email
- The newest (PAYMENT_SUCCESS) is first and REGISTER is last

## TC-AUDIT-03 show only actions by: CUSTOMER

**Steps**

1. Set Done by to Customers and click Load

**Expected result**

- Every action listed was done by the role CUSTOMER

## TC-AUDIT-04 show only actions by: STAFF

**Steps**

1. Set Done by to Staff and click Load

**Expected result**

- Every action listed was done by the role STAFF

## TC-AUDIT-05 show only actions by: ADMIN

**Steps**

1. Set Done by to Admins and click Load

**Expected result**

- Every action listed was done by the role ADMIN

## TC-AUDIT-06 page through older actions

**Steps**

1. Have a customer add a product to their cart 50 times
2. Enter their user ID and click Load
3. Click Older
4. Click Newer

**Expected result**

- Page 1 of 2 is shown first
- Older shows page 2, ending with REGISTER
- Newer goes back to page 1
