# Purchase to refund

One order followed through every role, using only the screens.

| | |
|---|---|
| **Script** | [`tests/journeys/purchase-to-refund.spec.js`](../../tests/journeys/purchase-to-refund.spec.js) |
| **Role** | Customer, staff, admin |
| **Before you start** | The shop has the Gamma Coffee Mug (MYR 25.00) and the WELCOME10 promotion. |

## TC-JOURNEY-01 customer buys, staff deliver, admin refunds

**Steps**

1. Register as a new customer
2. Find the mug, add it to the cart, apply WELCOME10 and place the order
3. Pay for it, then log out
4. As staff, set the order to PROCESSING
5. Create a van, load the order and dispatch the van, then log out
6. As the customer, ask for a refund, then log out
7. As an admin, approve the refund
8. Look up the order in the audit log

**Expected result**

- The order totals 22.50 after the discount
- It is PAID after payment and SHIPPED after dispatch
- The audit log shows it as REFUNDED
