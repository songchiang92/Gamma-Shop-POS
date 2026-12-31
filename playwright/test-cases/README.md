# Test cases

What each automated test does, in plain language, so it can be read or followed by hand.

- There is one document per script, in the same feature folder and with the same name:
  `test-cases/cart/checkout.test-case.md` describes `tests/cart/checkout.spec.js`.
- Every test has an ID such as `TC-CART-01`. The same ID and title are used in the document, the
  script, the test report and the screenshot folder.
- Run a single test case from the `playwright` folder: `npm run test:isolated -- -g TC-CART-01`
- After adding, renaming or removing a test, update its document and run `npm run check:test-cases`.
  It reports anything that doesn't match. New tests take the next free number; don't reuse old ones.

| Feature | Test case document | IDs | Script |
|---|---|---|---|
| access-control | [Menus and disabling accounts](access-control/menus-and-disabling-accounts.test-case.md) | TC-ACCESS-01 to 05 | [menus-and-disabling-accounts.spec.js](../tests/access-control/menus-and-disabling-accounts.spec.js) |
| api-only | [API functions without a screen](api-only/endpoints-without-a-screen.test-case.md) | TC-API-01 to 09 | [endpoints-without-a-screen.spec.js](../tests/api-only/endpoints-without-a-screen.spec.js) |
| audit | [Every action is recorded](audit/every-action-is-recorded.test-case.md) | TC-AUDIT-07 to 11 | [every-action-is-recorded.spec.js](../tests/audit/every-action-is-recorded.spec.js) |
| audit | [View the audit log](audit/view-audit-log.test-case.md) | TC-AUDIT-01 to 06 | [view-audit-log.spec.js](../tests/audit/view-audit-log.spec.js) |
| auth | [Guest cart kept after registering](auth/guest-cart-to-account.test-case.md) | TC-AUTH-01 | [guest-cart-to-account.spec.js](../tests/auth/guest-cart-to-account.spec.js) |
| auth | [Log in and register](auth/login-and-register.test-case.md) | TC-AUTH-02 to 07 | [login-and-register.spec.js](../tests/auth/login-and-register.spec.js) |
| auth | [Reset a password](auth/password-reset.test-case.md) | TC-AUTH-08 to 09 | [password-reset.spec.js](../tests/auth/password-reset.spec.js) |
| auth | [Session renewal and disabled accounts](auth/session-renewal-and-disabled-account.test-case.md) | TC-AUTH-10 to 11 | [session-renewal-and-disabled-account.spec.js](../tests/auth/session-renewal-and-disabled-account.spec.js) |
| cart | [Check out](cart/checkout.test-case.md) | TC-CART-01 to 04 | [checkout.spec.js](../tests/cart/checkout.spec.js) |
| cart | [Edit the cart](cart/edit-cart.test-case.md) | TC-CART-05 to 08 | [edit-cart.spec.js](../tests/cart/edit-cart.spec.js) |
| categories | [Product categories](categories/product-categories.test-case.md) | TC-CATEGORIES-01 to 04 | [product-categories.spec.js](../tests/categories/product-categories.spec.js) |
| dashboard | [Sales dashboard](dashboard/sales-dashboard.test-case.md) | TC-DASHBOARD-01 to 04 | [sales-dashboard.spec.js](../tests/dashboard/sales-dashboard.spec.js) |
| journeys | [Purchase to refund](journeys/purchase-to-refund.test-case.md) | TC-JOURNEY-01 | [purchase-to-refund.spec.js](../tests/journeys/purchase-to-refund.spec.js) |
| order-queue | [Find orders in the queue](order-queue/find-orders.test-case.md) | TC-QUEUE-01 to 03, 11 | [find-orders.spec.js](../tests/order-queue/find-orders.spec.js) |
| order-queue | [Handle an order](order-queue/handle-order.test-case.md) | TC-QUEUE-04 to 10 | [handle-order.spec.js](../tests/order-queue/handle-order.spec.js) |
| orders | [My orders](orders/my-orders.test-case.md) | TC-ORDERS-01 to 03 | [my-orders.spec.js](../tests/orders/my-orders.spec.js) |
| payments | [Pay for an order](payments/pay-for-order.test-case.md) | TC-PAYMENTS-01 to 02 | [pay-for-order.spec.js](../tests/payments/pay-for-order.spec.js) |
| payments | [Reconcile payments](payments/reconcile.test-case.md) | TC-PAYMENTS-03 | [reconcile.spec.js](../tests/payments/reconcile.spec.js) |
| products | [Low-stock alerts](products/low-stock-alerts.test-case.md) | TC-PRODUCTS-08 to 10 | [low-stock-alerts.spec.js](../tests/products/low-stock-alerts.spec.js) |
| products | [Manage products](products/manage-products.test-case.md) | TC-PRODUCTS-01 to 07 | [manage-products.spec.js](../tests/products/manage-products.spec.js) |
| profile | [Profile, notifications and account deletion](profile/profile-notifications-and-deletion.test-case.md) | TC-PROFILE-01 to 04 | [profile-notifications-and-deletion.spec.js](../tests/profile/profile-notifications-and-deletion.spec.js) |
| promotions | [Manage promotions](promotions/manage-promotions.test-case.md) | TC-PROMOTIONS-01 to 05 | [manage-promotions.spec.js](../tests/promotions/manage-promotions.spec.js) |
| refunds | [Request and review refunds](refunds/request-and-review-refunds.test-case.md) | TC-REFUNDS-01 to 03 | [request-and-review-refunds.spec.js](../tests/refunds/request-and-review-refunds.spec.js) |
| reports | [Run and export reports](reports/run-and-export-reports.test-case.md) | TC-REPORTS-01 to 07 | [run-and-export-reports.spec.js](../tests/reports/run-and-export-reports.spec.js) |
| reviews | [Product reviews](reviews/product-reviews.test-case.md) | TC-REVIEWS-01 to 04 | [product-reviews.spec.js](../tests/reviews/product-reviews.spec.js) |
| shipments | [Manage delivery vans](shipments/manage-delivery-vans.test-case.md) | TC-SHIPMENTS-01 to 07 | [manage-delivery-vans.spec.js](../tests/shipments/manage-delivery-vans.spec.js) |
| shop | [Browse and search products](shop/browse-and-search-products.test-case.md) | TC-SHOP-01 to 07 | [browse-and-search-products.spec.js](../tests/shop/browse-and-search-products.spec.js) |
