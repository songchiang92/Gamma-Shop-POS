# Reconcile payments

An admin can check that payments and orders agree.

| | |
|---|---|
| **Script** | [`tests/payments/reconcile.spec.js`](../../tests/payments/reconcile.spec.js) |
| **Role** | Admin |
| **Before you start** | A customer has just paid for an order. Payments is open. |

## TC-PAYMENTS-03 reconcile payments with orders

**Steps**

1. Click Run reconciliation

**Expected result**

- A result is shown
- The order just paid is not reported as a mismatch
