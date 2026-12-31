# Handle an order

Staff can take an order from payment to completion.

| | |
|---|---|
| **Script** | [`tests/order-queue/handle-order.spec.js`](../../tests/order-queue/handle-order.spec.js) |
| **Role** | Staff |
| **Before you start** | The order needed for each test exists and is open in the order queue. |

## TC-QUEUE-04 assign a staff member

**Steps**

1. Pick a staff member and assign them to a paid order

**Expected result**

- The order no longer shows as unassigned

## TC-QUEUE-05 move an order from paid to completed

**Steps**

1. Set a paid order to PROCESSING
2. Mark it packed
3. Mark it shipped
4. Mark it completed

**Expected result**

- The order shows PROCESSING, PACKED, SHIPPED and COMPLETED in turn

## TC-QUEUE-06 a finished order cannot go back to processing

**Steps**

1. Open a COMPLETED order
2. Try to set it to PROCESSING

**Expected result**

- An error is shown
- The order stays COMPLETED

## TC-QUEUE-07 cancel an unpaid order

**Steps**

1. Open an unpaid order and cancel it

**Expected result**

- The order becomes CANCELLED

## TC-QUEUE-08 correct the delivery address

**Steps**

1. Change the address and city of a paid order and save
2. Reload the page and open the order again

**Expected result**

- The new address and city are still there

## TC-QUEUE-09 add a note

**Steps**

1. Write a note on a paid order and add it

**Expected result**

- The note is shown on the order

## TC-QUEUE-10 download the invoice

**Steps**

1. Click Download invoice on a paid order

**Expected result**

- A valid PDF named `invoice-<order id>.pdf` downloads
