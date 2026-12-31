# Request and review refunds

A customer can ask for a refund and an admin decides.

| | |
|---|---|
| **Script** | [`tests/refunds/request-and-review-refunds.spec.js`](../../tests/refunds/request-and-review-refunds.spec.js) |
| **Role** | Customer, admin |
| **Before you start** | The customer has a paid order. For the admin tests they have already asked for a refund. |

## TC-REFUNDS-01 a customer asks for a refund

**Steps**

1. As the customer, open the order
2. Give the reason "Wrong size" and submit

**Expected result**

- The request is listed with that reason as PENDING

## TC-REFUNDS-02 an admin can approve a refund

**Steps**

1. As an admin, show PENDING refunds
2. Write a note and approve the request

**Expected result**

- The refund becomes APPROVED and the order REFUNDED
- The customer can see the note

## TC-REFUNDS-03 an admin can reject a refund

**Steps**

1. As an admin, show PENDING refunds
2. Write a note and reject the request

**Expected result**

- The refund becomes REJECTED and the order stays PAID
- The customer can see the note
