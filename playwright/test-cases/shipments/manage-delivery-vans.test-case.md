# Manage delivery vans

Staff can plan, load and send out vans.

| | |
|---|---|
| **Script** | [`tests/shipments/manage-delivery-vans.spec.js`](../../tests/shipments/manage-delivery-vans.spec.js) |
| **Role** | Staff |
| **Before you start** | Shipments is open. Where an order is needed, it is in PROCESSING. |

## TC-SHIPMENTS-01 create a van

**Steps**

1. Enter a label and a capacity of 3
2. Click Create van

**Expected result**

- The van is shown with 0 / 3 orders

## TC-SHIPMENTS-02 load an order onto a van

**Steps**

1. Create a van with a capacity of 3
2. Tick an unassigned order, choose the van and click Add to van

**Expected result**

- The van lists the order and shows 1 / 3

## TC-SHIPMENTS-03 select every order for one city

**Steps**

1. With two orders waiting for the same city, tick the city

**Expected result**

- Both orders are ticked

## TC-SHIPMENTS-04 change the capacity

**Steps**

1. Change a van's capacity to 8

**Expected result**

- The van shows the new capacity

## TC-SHIPMENTS-05 take an order off a van

**Steps**

1. Click Remove on an order in a van

**Expected result**

- The van shows 0 / 5
- The order is unassigned again

## TC-SHIPMENTS-06 dispatch a van

**Steps**

1. Click Dispatch on a loaded van and accept the confirmation
2. Open the dispatched vans

**Expected result**

- The van moves to the dispatched list with its order
- The order becomes SHIPPED

## TC-SHIPMENTS-07 cancel a van and return its orders

**Steps**

1. Click Cancel van on a loaded van and accept the confirmation

**Expected result**

- The van disappears
- Its order is unassigned again
