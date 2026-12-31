# Profile, notifications and account deletion

A customer can maintain or delete their own account.

| | |
|---|---|
| **Script** | [`tests/profile/profile-notifications-and-deletion.spec.js`](../../tests/profile/profile-notifications-and-deletion.spec.js) |
| **Role** | Customer |
| **Before you start** | Profile & notifications is open. |

## TC-PROFILE-01 update the profile

**Steps**

1. Change the name, phone, address and city and save
2. Reload the page

**Expected result**

- The header shows the new name
- The new address and city are still there

## TC-PROFILE-02 read notifications about an order

**Steps**

1. Pay for an order, then look at the notifications

**Expected result**

- A notification mentions the order number

## TC-PROFILE-03 deleting an account with orders disables it and keeps the orders

**Steps**

1. As a customer who has an order, delete the account and accept the confirmation
2. Try to log in again
3. As an admin, look up the order

**Expected result**

- The customer is signed out and can no longer log in
- The order is kept under their email

## TC-PROFILE-04 delete the account

**Steps**

1. As a customer without orders, delete the account and accept the confirmation
2. Try to log in again
3. Try to renew the old session

**Expected result**

- The customer is signed out and can no longer log in
- The old session is refused (401)
