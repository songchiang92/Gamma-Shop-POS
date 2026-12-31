# Pay for an order

A customer can pay, and try again after a failed payment.

| | |
|---|---|
| **Script** | [`tests/payments/pay-for-order.spec.js`](../../tests/payments/pay-for-order.spec.js) |
| **Role** | Customer |
| **Before you start** | The customer has one unpaid order, open in My orders. |

## TC-PAYMENTS-01 payment succeeds

**Steps**

1. Click Pay now
2. In the checkout popup, click Pay

**Expected result**

- The payment shows SUCCESS and the order PAID
- Pay now is no longer offered

## TC-PAYMENTS-02 payment fails, then the retry succeeds

**Steps**

1. Click Pay now
2. In the checkout popup, click Try a declined card
3. Click Retry payment
4. In the checkout popup, click Pay

**Expected result**

- After the failure: the payment shows FAILED and the order stays PENDING_PAYMENT
- After the retry: the payment shows SUCCESS and the order PAID
