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

- At least one action of that user is listed
