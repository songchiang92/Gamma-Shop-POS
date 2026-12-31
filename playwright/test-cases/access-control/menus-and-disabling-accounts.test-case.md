# Menus and disabling accounts

Each role sees only its own menu, and an admin can disable an account.

| | |
|---|---|
| **Script** | [`tests/access-control/menus-and-disabling-accounts.spec.js`](../../tests/access-control/menus-and-disabling-accounts.spec.js) |
| **Role** | Everyone, admin |
| **Before you start** | A new customer exists. |

## TC-ACCESS-01 menu for: signed out

**Steps**

1. Open the shop without logging in

**Expected result**

- The menu shows only Browse products, and Cart & checkout

## TC-ACCESS-02 menu for: customer

**Steps**

1. Open the shop as a customer

**Expected result**

- The menu also shows My orders, and Profile & notifications
- No staff or admin items are shown

## TC-ACCESS-03 menu for: staff

**Steps**

1. Open the shop as staff

**Expected result**

- The menu also shows Order queue, Shipments and Audit log
- No admin items are shown

## TC-ACCESS-04 menu for: admin

**Steps**

1. Open the shop as an admin

**Expected result**

- The menu also shows Access control, Products, Promotions, Payments, Refunds and Reports

## TC-ACCESS-05 an admin disables an account

**Steps**

1. As an admin, open Access control
2. Find the customer's row and click Disable
3. Accept the confirmation
4. Log out and log in as that customer

**Expected result**

- The permission matrix is shown
- The row changes to Disabled
- The customer's login is refused
