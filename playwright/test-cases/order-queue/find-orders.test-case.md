# Find orders in the queue

Staff can narrow the queue to the orders they need.

| | |
|---|---|
| **Script** | [`tests/order-queue/find-orders.spec.js`](../../tests/order-queue/find-orders.spec.js) |
| **Role** | Staff |
| **Before you start** | Order queue is open. |

## TC-QUEUE-01 filter by status

**Steps**

1. Choose the status PROCESSING
2. Choose the status COMPLETED

**Expected result**

- A PROCESSING order is listed first, then disappears

## TC-QUEUE-02 show only orders waiting to be handled

**Steps**

1. Click Show pending only

**Expected result**

- A paid order that nobody has started is listed
- An order already in PROCESSING is not

## TC-QUEUE-03 refresh picks up new orders

**Steps**

1. Show PAID orders
2. A customer pays for a new order
3. Click Refresh

**Expected result**

- The new order appears only after the refresh

## TC-QUEUE-11 the newest orders are listed first

**Steps**

1. Two customers pay, one after the other
2. Click Refresh

**Expected result**

- The later order is above the earlier one
