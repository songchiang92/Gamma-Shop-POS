# Gamma Shop API — Function Reference

What each backend function does, what it changes, and how it fails. For URLs, request bodies
and responses, see [API_ENDPOINTS.md](API_ENDPOINTS.md).

This covers the public functions of the service, security, scheduler and seeding classes under
`src/main/java/com/projectgamma/ecommerce`. Controllers are left out because they only pass
requests to these functions. The web frontend (`gamma-shop-ui`) is not covered.

## How to read this

- **Fails with** lists the HTTP status the caller receives. Services throw `ApiException`, and
  `GlobalExceptionHandler` turns it into a JSON error.
- Functions that write to the database run in a transaction: if any step fails, none of it is saved.
- `User` parameters are the logged-in account, taken from the access token.
- "Audit" means a row in `order_audit_logs`. "Action log" means a row in `user_action_logs`.

| Module | Classes |
|---|---|
| [Authentication](#authentication) | `AuthService` |
| [Accounts](#accounts) | `UserService` |
| [Products](#products) | `ProductService`, `ProductImageService`, `CategoryService`, `ReviewService` |
| [Cart](#cart) | `CartService` |
| [Promotions](#promotions) | `PromotionService` |
| [Orders](#orders) | `OrderService`, `InvoiceService` |
| [Stock reservations](#stock-reservations) | `InventoryService` |
| [Payments](#payments) | `PaymentService` |
| [Refunds](#refunds) | `RefundService` |
| [Shipments](#shipments) | `ShipmentService` |
| [Notifications](#notifications) | `NotificationService` |
| [Audit](#audit) | `AuditService` |
| [Reports](#reports) | `ReportService`, `ExportService` |
| [Security](#security) | `JwtService`, `CustomUserDetailsService`, request filters |
| [Background jobs and startup](#background-jobs-and-startup) | `ScheduledJobs`, `DataSeeder` |

---

## How the main flow fits together

```
CartService.addProduct
  → OrderService.createOrder            checks stock, applies promotion, saves the order
      → InventoryService.reserveForOrder    locks the stock
      → CartService.clearCartEntity         empties the cart
  → PaymentService.createPaymentIntent  returns the URL to pay at
  → PaymentService.handleWebhook        gateway reports the result
      → success: OrderService.markPaid
          → InventoryService.consumeForOrder    deducts the stock
      → failure: PaymentService.handlePaymentFailure    customer can retry
  → OrderService.updateProcessingStatus, or ShipmentService.dispatch
```

---

## Authentication

`auth/AuthService.java`

| Function | What it does | Fails with |
|---|---|---|
| `register(RegisterRequest)` | Creates a `CUSTOMER` account with a BCrypt-hashed password and returns a token pair. Writes the action log. | 409 email already used |
| `login(LoginRequest)` | Checks the password and returns a token pair. Writes the action log. | 401 wrong email or password; 403 account disabled |
| `refresh(RefreshRequest)` | Swaps a refresh token for a new pair. The old refresh token stops working. | 401 unknown, expired or already used token |
| `logout(User)` | Revokes all of the user's refresh tokens, on every device. Access tokens already issued work until they expire. | – |
| `forgotPassword(ForgotPasswordRequest)` | Creates a reset token valid for 30 minutes and sends it as a notification. The reply is the same for unknown emails. The token is only returned when `app.auth.expose-reset-token` is on. | – |
| `resetPassword(ResetPasswordRequest)` | Sets the new password, marks the reset token used, and revokes all refresh tokens. | 400 invalid, expired or used token |
| `createGuestSession()` | Creates a guest token valid for 7 days, for using a cart without an account. | – |
| `convertGuestToUser(ConvertGuestRequest)` | Registers an account and moves the guest cart into it. Each guest session converts once. | 404 unknown session; 409 already converted or email used; 400 session expired |

---

## Accounts

`user/UserService.java`

| Function | What it does | Fails with |
|---|---|---|
| `getProfile(userId)` | Returns the account's profile. | 404 |
| `updateProfile(userId, UpdateProfileRequest)` | Replaces name, phone, address and city. Fields left out are cleared, not kept. | 404 |
| `deleteUser(userId)` | Deletes the account, or disables it if it has orders, so order history is kept. Its refresh tokens stop working either way. Returns a message saying which happened. | 404 |
| `listUsers(Pageable)` | Pages through all accounts. | – |
| `listAssignableStaff()` | Enabled STAFF and ADMIN accounts, sorted by name. | – |
| `disableUserAccount(userId)` | Blocks the account immediately: no new logins, refresh tokens are revoked, and access tokens already issued stop working. | 404 |

---

## Products

### `product/ProductService.java`

| Function | What it does | Fails with |
|---|---|---|
| `listProducts(Pageable)` | Pages through active products. | – |
| `getProduct(id)` | Returns one active product. | 404 missing or inactive |
| `searchProducts(q, Pageable)` | Finds active products whose name, SKU or description contains `q`, ignoring case. | – |
| `filterProducts(q, categoryId, minPrice, maxPrice, inStock, Pageable)` | Finds active products matching every filter given. `q` works as in `searchProducts`. `inStock = true` keeps products with physical stock above 0, even if all of it is reserved; `false` and `null` have no effect. | – |
| `listAllProducts(Pageable)` | Pages through all products, including inactive ones. | – |
| `lowStockProducts()` | Active products at or below their low-stock level, emptiest first. | – |
| `createProduct(ProductRequest)` | Adds a product. Active unless `active` is `false`. | 409 SKU already used |
| `updateProduct(id, ProductRequest)` | Replaces the product's details, including stock. Leaving out `active` keeps its current value. | 404; 409 SKU belongs to another product |
| `deleteProduct(id)` | Deletes the product, or deactivates it if it appears in any order. Returns a message saying which happened. | 404 |
| `updateProductSlot(id, quantity)` | **Sets** physical stock to `quantity`. | 404 |
| `reslotProduct(id, quantity)` | **Adds** `quantity` to physical stock. | 404 |

### `product/ProductImageService.java`

| Function | What it does | Fails with |
|---|---|---|
| `uploadImage(productId, file, sortOrder)` | Saves the file in `app.uploads.dir/products` under a generated name and links it to the product. | 404; 400 empty file, not an image type, or already 5 images; 500 file could not be saved |
| `deleteImage(productId, imageId)` | Removes the database row and the file. If the file can't be deleted, it logs a warning and continues. | 404; 400 image belongs to another product |
| `updateImageOrder(productId, imageIds)` | Sets each image's order from its position in the list. IDs that don't belong to the product are ignored. | – |

### `category/CategoryService.java`

| Function | What it does | Fails with |
|---|---|---|
| `list()` | All categories by name. | – |
| `create(name)`, `rename(id, name)` | Names are unique, ignoring case. | 404; 409 name already used |
| `delete(id)` | Deletes the category. Its products are kept, without a category. | 404 |

### `review/ReviewService.java`

| Function | What it does | Fails with |
|---|---|---|
| `list(productId, Pageable)` | Reviews of an active product, newest first. | 404 |
| `mine(user, productId)` | The caller's review, and whether they may write one. | – |
| `save(user, productId, request)` | Writes or replaces the caller's one review of the product. They need a `COMPLETED` order for it. | 403 no completed order; 404 |
| `delete(user, reviewId)` | Deletes the caller's own review. Admins can delete any. | 403 someone else's; 404 |

The average rating and number of reviews are worked out by the database when a product is loaded
(`@Formula` in `Product`), so nothing has to keep them up to date.

---

## Cart

`cart/CartService.java`

A cart belongs to a logged-in user or a guest session. If both are sent, the user's cart is used.
Functions taking `(user, guestToken)` also fail with **400** if neither is given, and **401** if the
guest token is unknown or expired.

| Function | What it does | Fails with |
|---|---|---|
| `getOrCreateCart(user, guestToken)` | Returns the cart, creating an empty one if needed. | – |
| `addProduct(user, guestToken, AddToCartRequest)` | Adds a product, or increases its quantity if already in the cart. | 404 product missing; 400 product inactive or not enough stock |
| `updateQuantity(user, guestToken, productId, quantity)` | Sets the quantity. `0` removes the item. | 404 no cart or not in cart; 400 not enough stock |
| `removeItem(user, guestToken, productId)` | Same as `updateQuantity` with `0`. | 404 |
| `clearCart(user, guestToken)` | Removes every item. | 404 no cart yet |
| `mergeGuestCartIntoUser(guestToken, user)` | Moves guest items into the user's cart, adding quantities together, then deletes the guest cart. Stock is not checked here; checkout does that. | 401 |
| `getUserCartEntity(user)` | Internal. Returns the user's cart, or `null`. | – |
| `clearCartEntity(cart)` | Internal. Empties the cart after checkout. | – |
| `sendAbandonedCartReminders()` | Scheduled. Reminds registered users whose non-empty cart hasn't been touched for 24 hours. | – |

---

## Promotions

`promotion/PromotionService.java`

| Function | What it does | Fails with |
|---|---|---|
| `list(Pageable)` | Pages through all promotions. | – |
| `get(id)` | Returns one promotion. | 404 |
| `create(PromotionRequest)` | Adds a promotion. Active unless `active` is `false`. | 409 code already used |
| `update(id, PromotionRequest)` | Replaces the promotion's details. Leaving out `active` keeps its current value. | 404; 409 code belongs to another promotion |
| `delete(id)` | Deletes the promotion, or deactivates it if an order used it. Returns a message saying which happened. | 404 |
| `assignToProduct(promotionId, productId)` | Limits the promotion to this product, along with any others assigned. | 404 |
| `removeFromProduct(promotionId, productId)` | Removes that link. With no products left, the promotion applies to the whole order. | 404 promotion missing |
| `validatePromotionEligibility(code)` | Returns the promotion if it is active and within its start and end dates. | 404 unknown code; 400 not active now |
| `calculateDiscount(promotion, lines)` | Works out the discount, rounded half-up to 2 decimals. See below. | 400 no line qualifies |
| `notifyAllCustomers(promotionId)` | Notifies every enabled customer. Returns how many. | 404 |

**Discount rules.** Only lines for the promotion's products count, or every line if it has none.
`PERCENTAGE` takes that percent of the qualifying amount. `FIXED` takes the fixed amount, but never
more than the qualifying amount. Checkout also caps the discount at the order subtotal.

---

## Orders

### `order/OrderService.java`

**Checkout**

| Function | What it does | Fails with |
|---|---|---|
| `createOrder(user, CheckoutRequest)` | Turns the cart into a `PENDING_PAYMENT` order. Checks stock, applies the promotion, copies product names and prices, reserves stock, empties the cart, writes the audit and action logs, and sends a confirmation. A missing address or city comes from the profile. The first address given is saved to the profile. | 400 empty cart, no address, or promotion doesn't apply; 404 unknown code; 409 not enough stock |
| `previewOrder(user, CheckoutRequest)` | Calculates the totals without creating anything. | 400 empty cart or promotion doesn't apply; 404 unknown code |
| `validateStockBeforeCheckout(user)` | Lists cart items that exceed available stock. An empty list means all is well. | – |

**Reading orders**

| Function | What it does | Fails with |
|---|---|---|
| `getOrder(requester, orderId)` | Returns one order. Customers see only their own; staff and admins see all. | 404; 403 |
| `listMyOrders(user, Pageable)` | Pages through the user's own orders, newest first. | – |
| `listAllOrders(status, userId, Pageable)` | Pages through all orders, newest first. Both filters are optional. | – |
| `viewPendingOrders(Pageable)` | Pages through `PAID` orders waiting for staff, longest waiting first. | – |
| `find(orderId)` | Internal. Loads an order. | 404 |
| `toResponse(order)` | Internal. Converts an order to its JSON shape. | – |

**Changing orders**

| Function | What it does | Fails with |
|---|---|---|
| `transition(order, target, actor, action, details)` | Internal. Every status change goes through here. Checks the change is allowed, saves it, writes the audit and notifies the customer. | 409 change not allowed |
| `markPaid(order, actor)` | Internal. On successful payment, deducts stock, sets `PAID` and notifies the customer. Does nothing if already `PAID`. | 409 order can't become `PAID`, e.g. it was cancelled |
| `cancelOrder(user, orderId)` | Customer cancels their own unpaid order. | 404; 403; 409 already paid |
| `cancelOrderByStaff(orderId, actor)` | Staff cancel any unpaid order. | 404; 409 already paid |
| `cancelInternal(order, actor)` | Internal. Shared by both: releases reserved stock and sets `CANCELLED`. | 409 |
| `refundOrder(order, actor)` | Internal. Sets `REFUNDED` and adds the items back to stock. | 409 |

**Staff tools**

| Function | What it does | Fails with |
|---|---|---|
| `assignToStaff(orderId, staffId, actor)` | Assigns the order to a STAFF or ADMIN account. Writes the audit. | 404; 400 not a staff account |
| `updateProcessingStatus(orderId, target, actor)` | Sets `PROCESSING`, `PACKED`, `SHIPPED` or `COMPLETED`. | 400 any other status; 404; 409 change not allowed |
| `updateShippingAddress(orderId, address, city, actor)` | Corrects the delivery address. Writes the audit. Works at any status. | 404 |
| `addNote(orderId, author, text)` | Adds an internal note. | 404 |
| `getNotes(orderId)` | Lists notes, oldest first. | 404 |
| `audit(order, actor, action, from, to, details)` | Internal. Adds an audit row, and an action log row when a person did it. `actor` is `null` for system actions. | – |

**Allowed status changes**

| From | To |
|---|---|
| `PENDING_PAYMENT` | `PAID`, `CANCELLED` |
| `PAID` | `PROCESSING`, `REFUNDED` |
| `PROCESSING` | `PACKED`, `SHIPPED`, `COMPLETED`, `REFUNDED` |
| `PACKED` | `SHIPPED`, `REFUNDED` |
| `SHIPPED` | `COMPLETED`, `REFUNDED` |
| `COMPLETED` | `REFUNDED` |
| `CANCELLED`, `REFUNDED` | none (final) |

### `order/InvoiceService.java`

| Function | What it does | Fails with |
|---|---|---|
| `generateInvoicePdf(orderId)` | Returns the order as an A4 PDF invoice. | 404 |

---

## Stock reservations

`inventory/InventoryService.java`

**Available stock = physical stock − active reservations.** Reserving doesn't change physical stock;
paying does.

| Function | What it does |
|---|---|
| `availableQuantity(product)` | Returns available stock, never below 0. |
| `reserveForOrder(order)` | Reserves every item for `app.reservation.expiry-minutes`. Does not check stock itself. |
| `releaseForOrder(order)` | Releases the order's reservations after a cancellation or payment timeout. |
| `consumeForOrder(order)` | Marks reservations used and deducts physical stock, never below 0. It deducts even if the reservation had already expired. |
| `activeReservationCount(order)` | Counts the order's active reservations. |
| `releaseExpiredReservations()` | Scheduled. Releases reservations past their expiry time. |

**Low-stock alerts.** `alertIfNewlyLow(product, wasLow)` sends every admin a `LOW_STOCK` notification when
a product goes from above its level to at or below it: after a payment, a stock change or an edit. It
does not repeat while the product stays low. Physical stock counts, not what unpaid orders reserve.

---

## Payments

`payment/PaymentService.java`

Functions taking `requester` fail with **404** if the order is missing and **403** if it belongs to
another customer. Staff and admins can access any order.

| Function | What it does | Fails with |
|---|---|---|
| `createPaymentIntent(requester, orderId)` | Starts a payment and returns the URL to pay at. Reuses an unfinished payment if there is one. | 409 order not awaiting payment |
| `retryPayment(requester, orderId)` | Starts another attempt after a failure or timeout. Reserves stock again if the reservation was released. | 400 no earlier attempt; 409 last attempt not `FAILED` or `TIMEOUT` |
| `listForOrder(requester, orderId)` | Lists the order's payment attempts, newest first. | – |
| `computeSignature(intentId, status, timestamp)` | Returns the HMAC-SHA256 hex signature of `intentId\|status\|timestamp`, using `app.payment.webhook-secret`. | – |
| `handleWebhook(WebhookRequest, signature)` | Processes the gateway's result. Success marks the order paid; anything else records a failure. Repeat calls for a finished payment are ignored. The timestamp is signed, but its age is not checked. | 401 bad signature; 404 unknown payment |
| `handlePaymentFailure(payment, gatewayRef)` | Internal. Marks the payment `FAILED`. The order stays unpaid so the customer can retry. | – |
| `handlePaymentTimeouts()` | Scheduled. Marks payments unfinished after `app.payment.timeout-minutes` as `TIMEOUT` and releases their stock. The order stays `PENDING_PAYMENT`. | – |
| `markOrderRefunded(order)` | Internal. Marks the successful payment `REFUNDED`. **Does not send money back**; a real gateway would need a refund call here. | – |
| `reconcilePaymentRecords()` | Lists orders whose status disagrees with their payments. Reads every order, so it slows down as orders grow. | – |

---

## Refunds

`refund/RefundService.java`

| Function | What it does | Fails with |
|---|---|---|
| `create(requester, CreateRefundRequest)` | Requests a refund for the customer's own paid order. Writes the audit and action logs. | 404; 403; 409 order not refundable, or a request is already pending |
| `listMine(requester)` | Lists the user's requests, newest first. | – |
| `listAdmin(status, Pageable)` | Pages through all requests. `status` is optional. | – |
| `approve(admin, refundId, note)` | Sets the order to `REFUNDED`, returns items to stock and marks the payment `REFUNDED`. | 404; 409 already reviewed |
| `reject(admin, refundId, note)` | Rejects the request. The order doesn't change. Writes the audit. | 404; 409 already reviewed |

---

## Shipments

`shipment/ShipmentService.java`

A shipment is one van going to one city. Once it is dispatched, it can't be changed: functions that
change a van fail with **409** after that, and with **404** if the van doesn't exist.

| Function | What it does | Fails with |
|---|---|---|
| `listUnassignedOrders(city)` | Lists `PAID`, `PROCESSING` and `PACKED` orders not on a van, sorted by city then age. `city` is optional. | – |
| `listShipments(status)` | Lists vans, newest first. `status` is optional. | – |
| `getShipment(id)` | Returns one van and its orders. | 404 |
| `createShipment(CreateShipmentRequest, staff)` | Creates a van in `PLANNING`. Capacity defaults to 12 orders. | 400 capacity below 1 |
| `addOrder(shipmentId, orderId)` | Loads an order. If the van has no city yet, it takes the order's city. | 400 order not ready or has no city; 409 already on a van, van full, or different city |
| `removeOrder(shipmentId, orderId)` | Takes an order off the van. The van keeps its city. | 400 order not on this van |
| `updateCapacity(shipmentId, capacity)` | Changes how many orders fit. | 400 below 1 or below the number loaded |
| `dispatch(shipmentId, actor)` | Sets every loaded order to `SHIPPED` and the van to `DISPATCHED`. `PAID` orders pass through `PROCESSING` first. | 400 van is empty |
| `deleteShipment(shipmentId)` | Deletes the van. Its orders become unassigned. | – |

---

## Notifications

`notification/NotificationService.java`

Every notification is saved in the `notifications` table. Emails are only sent when
`app.mail.enabled=true`; otherwise the message is also written to the application log.

| Function | Sent when |
|---|---|
| `orderConfirmation(order)` | An order is created |
| `paymentSuccess(order)` | Payment succeeds |
| `orderStatusUpdate(order, fromStatus, toStatus)` | An order's status changes |
| `promotionNotification(user, promotion)` | An admin broadcasts a promotion |
| `abandonedCartReminder(user, itemCount)` | A cart is left for 24 hours |
| `passwordReset(user, token)` | A password reset is requested. The message contains the token, so with email off it appears in the log. |

| Function | What it does |
|---|---|
| `send(user, type, subject, body)` | Used by all of the above. Saves the message, then emails or logs it. An email failure is recorded as `FAILED` and doesn't stop the caller. |
| `listForUser(userId)` | Lists the user's notifications, newest first. |

---

## Audit

`audit/AuditService.java`

| Function | What it does |
|---|---|
| `track(action, details)` | Records an action of the person making the current request. |
| `track(user, action, details)` | The same for a given user, or `null` for a guest. It joins the caller's transaction, so an action that fails and is undone is not recorded. |
| `orderAudit(orderId)` | Returns an order's history, oldest first. Empty if the order doesn't exist. |
| `userActions(userId, role, Pageable)` | Pages through all recorded actions, newest first. `userId` and `role` are optional. |

`Changes` (same folder) builds the "price from 12.34 to 15.00" text for updates.

**Recorded actions**

| Who | Actions |
|---|---|
| Everyone with an account | `REGISTER`, `LOGIN`, `LOGOUT`, `REQUEST_PASSWORD_RESET`, `RESET_PASSWORD`, `UPDATE_PROFILE`, `DELETE_ACCOUNT` |
| Guest | `START_GUEST_SESSION`, and the cart actions below with "Guest:" in the details |
| Customer: cart | `ADD_TO_CART`, `UPDATE_CART`, `REMOVE_FROM_CART`, `CLEAR_CART`, `MERGE_GUEST_CART` |
| Customer: orders | `ORDER_CREATED`, `ORDER_CANCELLED`, `START_PAYMENT`, `RETRY_PAYMENT`, `PAYMENT_SUCCESS`, `PAYMENT_FAILED`, `REFUND_REQUESTED` |
| Customer: reviews | `WRITE_REVIEW`, `UPDATE_REVIEW`, `DELETE_REVIEW` (also when an admin removes one) |
| Staff: orders | `ASSIGNED_TO_STAFF`, `STATUS_PROCESSING`, `STATUS_PACKED`, `STATUS_SHIPPED`, `STATUS_COMPLETED`, `ORDER_CANCELLED`, `SHIPPING_ADDRESS_UPDATED`, `NOTE_ADDED`, `DOWNLOAD_INVOICE` |
| Staff: vans | `CREATE_VAN`, `LOAD_VAN`, `UNLOAD_VAN`, `CHANGE_VAN_CAPACITY`, `DISPATCH_VAN`, `CANCEL_VAN` |
| Admin: products | `CREATE_PRODUCT`, `UPDATE_PRODUCT`, `DELETE_PRODUCT`, `SET_STOCK`, `RESTOCK`, `UPLOAD_PRODUCT_IMAGE`, `DELETE_PRODUCT_IMAGE`, `REORDER_PRODUCT_IMAGES` |
| Admin: categories | `CREATE_CATEGORY`, `RENAME_CATEGORY`, `DELETE_CATEGORY` |
| Admin: promotions | `CREATE_PROMOTION`, `UPDATE_PROMOTION`, `DELETE_PROMOTION`, `ADD_PROMOTION_PRODUCT`, `REMOVE_PROMOTION_PRODUCT`, `NOTIFY_PROMOTION` |
| Admin: other | `ORDER_REFUNDED`, `REFUND_REJECTED`, `DISABLE_ACCOUNT`, `RECONCILE_PAYMENTS`, `EXPORT_REPORT` |

Not recorded: viewing or searching, previewing totals, checking stock, automatic session renewal,
scheduled jobs, and attempts that were refused (including a wrong password). Profile changes list
which fields changed, not their contents. Orders placed, orders cancelled and refund requests made
before this list existed appear as `CREATE_ORDER`, `CANCEL_ORDER` and `REQUEST_REFUND`.

To record a new action, call `auditService.track` in the same function that makes the change, and add
it to `playwright/tests/audit/every-action-is-recorded.spec.js`.

---

## Reports

### `report/ReportService.java`

Dates include both the start and end day, and use the date the order was **created**. Only `PAID`,
`PROCESSING`, `PACKED`, `SHIPPED` and `COMPLETED` orders count, so refunded orders are left out.

| Function | What it returns |
|---|---|
| `dailySales(start, end)` | Orders and revenue per day. Days with no sales are left out. |
| `monthlySales(year)` | Orders and revenue per month. Months with no sales are left out. |
| `productSales(start, end)` | Units and sales per product, highest sales first. Before order discounts. |
| `topProducts(start, end, limit)` | The same, by most units sold, limited to `limit`. |
| `revenueSummary(start, end)` | Order count, gross, discounts and net for the period. |

### `report/ExportService.java`

| Function | What it does |
|---|---|
| `respond(format, filenameBase, title, headers, rows, jsonBody)` | Returns the report as a `csv` or `pdf` download. Any other format returns JSON. |
| `toCsv(headers, rows)` | Builds CSV text, quoting values that contain commas, quotes or line breaks. |
| `toPdf(title, headers, rows)` | Builds an A4 PDF table. |

---

## Security

| Function | What it does |
|---|---|
| `JwtService.generateAccessToken(user)` | Creates a signed access token holding the user's email, ID and role. Lasts `app.jwt.access-token-minutes`. |
| `JwtService.extractUsername(token)` | Returns the email in a valid token. Throws if it is invalid. |
| `JwtService.isValid(token)` | Returns whether the signature is right and the token hasn't expired. |
| `CustomUserDetailsService.loadUserByUsername(email)` | Loads the account for Spring Security. Throws `UsernameNotFoundException` if missing. |

Two filters run on requests before they reach a controller:

| Filter | What it does |
|---|---|
| `AuthRateLimitFilter` | Limits each IP address on the login, register, password reset and guest endpoints. Returns 429 over the limit. |
| `JwtAuthenticationFilter` | Reads `Authorization: Bearer <token>` and identifies the user. With a missing or invalid token, or a disabled account, the request continues as anonymous, and URLs that need a login return 401. The account is read from the database each time, so role changes and disabling apply immediately. |

`JsonSecurityErrorHandler` writes the JSON for requests these rules stop: 401 when not logged in, 403 when
not allowed. `PagingParameterInterceptor` rejects `page`, `size` and `limit` values that are too low with 400.

Which roles can reach which URLs is set in `config/SecurityConfig.java`, with admin-only controllers
marked `@PreAuthorize("hasRole('ADMIN')")`.

---

## Background jobs and startup

`scheduler/ScheduledJobs.java` waits this long after each run finishes before starting the next:

| Function | Interval | Calls |
|---|---|---|
| `handlePaymentTimeouts()` | 5 minutes | `PaymentService.handlePaymentTimeouts` |
| `releaseExpiredReservations()` | 5 minutes | `InventoryService.releaseExpiredReservations` |
| `abandonedCartReminders()` | 1 hour | `CartService.sendAbandonedCartReminders` |

`config/DataSeeder.java`: `run(args)` creates the demo admin, staff and customer accounts at startup if
they don't exist. Set `app.seed.enabled=false` to turn it off, which you should do on any public server.
