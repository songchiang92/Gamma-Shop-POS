# Log in and register

Accounts can be created and used, and wrong details are refused.

| | |
|---|---|
| **Script** | [`tests/auth/login-and-register.spec.js`](../../tests/auth/login-and-register.spec.js) |
| **Role** | Everyone |
| **Before you start** | The login page is open. |

## TC-AUTH-02 register a new customer

**Steps**

1. Open the Register tab
2. Fill in the form with a new email
3. Click Create account

**Expected result**

- The new name appears in the header with the role CUSTOMER
- Browse products opens

## TC-AUTH-03 an email can only be registered once

**Steps**

1. Register with an email that already has an account

**Expected result**

- An error is shown and no account is created

## TC-AUTH-04 STAFF logs in and lands on the order queue

**Steps**

1. Log in with the staff account

**Expected result**

- The role shown is STAFF
- The order queue opens

## TC-AUTH-05 ADMIN logs in and lands on the order queue

**Steps**

1. Log in with the admin account

**Expected result**

- The role shown is ADMIN
- The order queue opens

## TC-AUTH-06 a wrong password is refused

**Steps**

1. Log in with a correct email and a wrong password

**Expected result**

- An error is shown
- Nobody is logged in

## TC-AUTH-07 log out ends the session

**Steps**

1. Log in as a customer
2. Click Log out
3. Reload the page

**Expected result**

- The page stays signed out
- My orders is no longer in the menu
