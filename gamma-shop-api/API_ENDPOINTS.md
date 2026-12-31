# Gamma Shop API — Endpoint Reference

Every HTTP endpoint the API exposes, grouped by module. This is the same information
Swagger UI shows at **http://localhost:8080/swagger-ui.html** — use Swagger to try calls
interactively; use this file to scan or search.
For what happens inside each call, see [FUNCTIONS.md](FUNCTIONS.md).

Base URL: `http://localhost:8080`

---

## Conventions

### Authentication

| Header | Used by | How to get it |
|---|---|---|
| `Authorization: Bearer <accessToken>` | logged-in users | `POST /api/auth/login` or `/register` → `accessToken` (valid 30 min) |
| `X-Guest-Token: <guestToken>` | guests (cart only) | `POST /api/auth/guest` → `guestToken` |

Refresh an expired access token with `POST /api/auth/refresh` (refresh token valid 7 days). Each
refresh token works once: save the new one from the response.

### Access levels used in the tables below

| Level | Meaning |
|---|---|
| **Public** | no token needed |
| **Guest/User** | `X-Guest-Token` **or** `Authorization` (cart endpoints) |
| **User** | any logged-in account (CUSTOMER, STAFF or ADMIN) |
| **Staff+Admin** | role STAFF or ADMIN (`/api/admin/**` base rule) |
| **Admin** | role ADMIN only (method-level `@PreAuthorize`) |

### Error shape

All errors return JSON:

```json
{ "timestamp": "...", "status": 409, "error": "Conflict", "message": "Order is PAID, not awaiting payment" }
```

The UI shows `message`. Validation errors also list each bad field:

```json
{ "timestamp": "...", "status": 400, "error": "Bad Request", "message": "Validation failed",
  "fieldErrors": { "email": "must be a well-formed email address" } }
```

| Status | When |
|---|---|
| `400` | A field, parameter or the JSON itself is invalid, or the request doesn't make sense (e.g. empty cart) |
| `401` | Access token missing, invalid or expired, or its account is disabled: refresh it or log in again. Also wrong login details, or a bad refresh token, guest token or webhook signature |
| `403` | Logged in, but wrong role or someone else's order. Also logging in to a disabled account |
| `404` | The item or URL doesn't exist |
| `405`, `413`, `415` | Wrong HTTP method, upload too large, or wrong content type |
| `409` | Conflicts with the current state (e.g. order already paid, or email, SKU or promotion code already used) |
| `429` | Too many attempts; see below |
| `500` | Unexpected server error |

### Rate limit

Each IP address can make 30 calls a minute to each of these: `login`, `register`, `forgot-password`,
`reset-password`, `guest` and `guest/convert`. After that the API returns `429` with a `Retry-After`
header giving the seconds to wait. Change it with `AUTH_REQUESTS_PER_MINUTE`.

### Calling from a browser

Only the websites in `CORS_ALLOWED_ORIGINS` can call the API from a browser. By default that is the
local UI on ports 5173 and 4173. Tools such as Postman and curl are not affected.

### Pagination

List endpoints that page take `?page=0&size=20` and return:

```json
{ "content": [ ... ], "page": 0, "size": 20, "totalElements": 42, "totalPages": 3 }
```

`page` starts at 0 and `size` must be at least 1. The default `size` is 20, or 50 for `/api/admin/audit/user-actions`.

### Formats

Money is a number in MYR; trailing zeros can be dropped, so format it yourself (`99.8` means RM 99.80).
Date-times look like `2026-12-31T15:30:00`, sometimes with fractions of a second, and have no time zone (server
time). `?` after a field name means it is optional.

---

## Authentication — `/api/auth` (Public)

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/auth/register` | `{ email, password (≥8), fullName, phone? }` | `201` `AuthResponse` `{ accessToken, refreshToken, tokenType, user }` |
| POST | `/api/auth/login` | `{ email, password }` | `AuthResponse` |
| POST | `/api/auth/refresh` | `{ refreshToken }` | `AuthResponse` (new token pair) |
| POST | `/api/auth/logout` | – | `{ message }` — revokes all the caller's refresh tokens; send the `Authorization` header, or nothing is revoked |
| POST | `/api/auth/forgot-password` | `{ email }` | `{ message }` (plus `devResetToken` only when `EXPOSE_RESET_TOKEN=true`, for local development) |
| POST | `/api/auth/reset-password` | `{ token, newPassword (≥8) }` | `{ message }` |
| POST | `/api/auth/guest` | – | `201` `{ guestToken, expiresAt, usage }` |
| POST | `/api/auth/guest/convert` | `{ guestToken, email, password, fullName, phone? }` | `201` `AuthResponse` — creates the account **and** merges the guest cart |

New accounts are always `CUSTOMER`. Roles are seeded/managed in the DB, not via the API.

---

## Account — `/api/users` (User)

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/users/me` | – | `UserResponse` `{ id, email, fullName, phone, address, city, role, enabled, createdAt }` |
| PUT | `/api/users/me` | `{ fullName, phone?, address?, city? }` | updated `UserResponse` — replaces every field, so a field left out is cleared |
| DELETE | `/api/users/me` | – | `{ message }` — hard-deletes if no orders exist, otherwise disables the account |

---

## Products (catalog) — `/api/products` (Public, read-only)

| Method | Path | Query | Returns |
|---|---|---|---|
| GET | `/api/products` | `page`, `size` | page of `ProductResponse` (active products) |
| GET | `/api/products/{id}` | – | `ProductResponse` `{ id, sku, name, description, price, slotQuantity, availableQuantity, active, categoryId, categoryName, lowStockThreshold, lowStock, averageRating, reviewCount, images[], promotionCodes[], createdAt }` |
| GET | `/api/products/search` | `q` (required), `page`, `size` | page of `ProductResponse` whose name, SKU or description contains `q` |
| GET | `/api/products/filter` | `q?`, `categoryId?`, `minPrice?`, `maxPrice?`, `inStock?` (bool), `page`, `size` | page of `ProductResponse` matching all of them |
| GET | `/api/products/{id}/reviews` | `page`, `size` | page of `ReviewResponse` `{ id, authorName, rating, comment, createdAt }`, newest first; `authorName` is the first name only |
| GET | `/api/categories` | – | `[ { id, name } ]`, by name |

`availableQuantity` = physical stock − quantity currently reserved by unpaid orders. `inStock=true`
checks physical stock, so a fully reserved product still appears; `inStock=false` has no effect.

---

## Reviews — `/api/reviews` (User)

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/reviews/products/{productId}` | – | `{ canReview, review }` for the caller; `review` is `null` if they haven't written one |
| PUT | `/api/reviews/products/{productId}` | `{ rating (1 to 5), comment? (max 1000) }` | `ReviewResponse` — writes the caller's review or replaces it; `403` unless they have a `COMPLETED` order for the product |
| DELETE | `/api/reviews/{id}` | – | `{ message }` — own review, or any review as ADMIN |

---

## Cart — `/api/cart` (Guest/User)

Works with either token; if both are sent, the user's cart is used. Logging in or registering does
**not** merge the guest cart by itself: call `/api/cart/merge` afterwards, or register with
`/api/auth/guest/convert`, which merges it for you.

Each item is `{ productId, productName, unitPrice, quantity, lineTotal }`.

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/cart` | – | `CartResponse` `{ cartId, items[], subtotal, updatedAt }` |
| POST | `/api/cart` | – | `CartResponse` — get-or-create |
| POST | `/api/cart/items` | `{ productId, quantity (≥1) }` | `CartResponse` — adds or increments |
| PUT | `/api/cart/items/{productId}` | `{ quantity (≥0) }` | `CartResponse` — `0` removes the line |
| DELETE | `/api/cart/items/{productId}` | – | `CartResponse` |
| DELETE | `/api/cart` | – | `{ message }` — empties the cart |
| POST | `/api/cart/merge` | – (needs **both** `Authorization` and `X-Guest-Token`) | `CartResponse` — folds the guest cart into the user's |

---

## Promotions (customer) — `/api/promotions` (User)

| Method | Path | Query | Returns |
|---|---|---|---|
| GET | `/api/promotions/validate` | `code` | `{ valid, code, discountType, estimatedDiscount }` — estimate is against the caller's current cart; `404` if the code is unknown; `400` if it isn't active, doesn't apply to the cart, or the cart is empty |

---

## Orders (customer) — `/api/orders` (User)

Guests cannot check out — convert first via `/api/auth/guest/convert`.

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/orders` | `{ promotionCode?, shippingAddress?, shippingCity? }` | `201` `OrderResponse` — address/city fall back to the profile; first address given is saved as the profile default; stock is reserved; status `PENDING_PAYMENT` |
| POST | `/api/orders/preview` | `{ promotionCode? }` | `CheckoutPreviewResponse` `{ subtotal, discountTotal, grandTotal, promotionCode }` — no order created |
| POST | `/api/orders/validate-stock` | – | `{ ok, issues: [ { productId, productName, requested, available } ] }` |
| GET | `/api/orders` | `page`, `size` | page of `OrderResponse` (the caller's own) |
| GET | `/api/orders/{id}` | – | `OrderResponse` `{ id, orderNumber, status, subtotal, discountTotal, grandTotal, promotionCode, userEmail, assignedStaffEmail, shippingAddress, shippingCity, shipmentId, createdAt, items[] }` (owner, or any STAFF/ADMIN) |
| POST | `/api/orders/{id}/cancel` | – | `OrderResponse` — only while `PENDING_PAYMENT`; releases the stock reservation |

### Order lifecycle

```
PENDING_PAYMENT ──pay──▶ PAID ──▶ PROCESSING ──▶ PACKED ──▶ SHIPPED ──▶ COMPLETED
       │                   │           │            │           │
       └──cancel──▶ CANCELLED          └────────────┴───────────┴──▶ REFUNDED (via approved refund)
```

Allowed transitions: `PENDING_PAYMENT→{PAID,CANCELLED}`, `PAID→{PROCESSING,REFUNDED}`,
`PROCESSING→{PACKED,SHIPPED,COMPLETED,REFUNDED}`, `PACKED→{SHIPPED,REFUNDED}`,
`SHIPPED→{COMPLETED,REFUNDED}`, `COMPLETED→{REFUNDED}`.

---

## Payments (customer) — `/api/payments` (User, except the webhook)

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/payments/intent/{orderId}` | – | `201` `PaymentIntentResponse` `{ paymentId, intentId, amount, currency, redirectUrl, status }` — reuses an open intent if one exists |
| POST | `/api/payments/retry/{orderId}` | – | `201` `PaymentIntentResponse` — only after the last attempt was `FAILED` or `TIMEOUT` |
| GET | `/api/payments/order/{orderId}` | – | `PaymentResponse[]` `{ id, intentId, amount, currency, status, gatewayRef, attempts, createdAt }` |
| POST | `/api/payments/webhook` | `WebhookRequest` + header `X-Signature` | `{ received: true }` — **Public**; the gateway calls this; verified by HMAC-SHA256 |

Payment statuses: `CREATED → PENDING → SUCCESS | FAILED | TIMEOUT`, plus `REFUNDED`.

### Mock gateway — `/api/mock-gateway` (Public)

Stands in for the external hosted payment page so the flow is testable locally.

| Method | Path | Query | Returns |
|---|---|---|---|
| GET | `/api/mock-gateway/pay/{intentId}` | – | `{ gateway, intentId, instructions }` — the "payment page" |
| POST | `/api/mock-gateway/pay/{intentId}/complete` | `outcome=success` \| `fail` | `{ intentId, outcome, gatewayRef, message }` — signs the result and processes it the same way as a real webhook |

---

## Refunds (customer) — `/api/refunds` (User)

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/refunds` | `{ orderId, reason }` | `201` `RefundResponse` `{ id, orderId, orderNumber, requestedByEmail, reason, status, reviewNote, createdAt, reviewedAt }` — own orders only, once paid; one pending request per order |
| GET | `/api/refunds` | – | `RefundResponse[]` — the caller's own requests |

---

## Notifications — `/api/notifications` (User)

| Method | Path | Returns |
|---|---|---|
| GET | `/api/notifications` | `NotificationView[]` `{ id, type, subject, body, status, createdAt }` — order confirmations, payment results, status updates, promo broadcasts |

---

# Back office

## Order queue / Middle office — `/api/admin/orders` (Staff+Admin)

| Method | Path | Body / Query | Returns |
|---|---|---|---|
| GET | `/api/admin/orders` | `status?`, `userId?`, `page`, `size` | page of `OrderResponse` (all customers), newest first |
| GET | `/api/admin/orders/pending` | `page`, `size` | page of `OrderResponse` with status `PAID` (waiting to be handled), longest waiting first |
| GET | `/api/admin/orders/assignable-staff` | – | `UserResponse[]` — enabled STAFF/ADMIN users, for the assignee picker |
| GET | `/api/admin/orders/{id}` | – | `OrderResponse` |
| POST | `/api/admin/orders/{id}/assign` | `{ staffId }` | `OrderResponse` — target must be STAFF/ADMIN |
| POST | `/api/admin/orders/{id}/status` | `{ status }` | `OrderResponse` — only `PROCESSING`/`PACKED`/`SHIPPED`/`COMPLETED`; transition is validated |
| POST | `/api/admin/orders/{id}/packed` | – | `OrderResponse` — shortcut for `status: PACKED` |
| POST | `/api/admin/orders/{id}/shipped` | – | `OrderResponse` |
| POST | `/api/admin/orders/{id}/completed` | – | `OrderResponse` |
| POST | `/api/admin/orders/{id}/cancel` | – | `OrderResponse` — staff cancel of an unpaid order |
| PATCH | `/api/admin/orders/{id}/address` | `{ shippingAddress, shippingCity }` | `OrderResponse` — fix a delivery address before routing |
| POST | `/api/admin/orders/{id}/notes` | `{ note }` | `OrderNoteResponse` `{ id, authorEmail, note, createdAt }` |
| GET | `/api/admin/orders/{id}/notes` | – | `OrderNoteResponse[]` |
| GET | `/api/admin/orders/{id}/invoice` | – | `application/pdf` (attachment) |

## Shipments / delivery routing — `/api/admin/shipments` (Staff+Admin)

Group paid orders onto vans by delivery city.

| Method | Path | Body / Query | Returns |
|---|---|---|---|
| GET | `/api/admin/shipments/unassigned` | `city?` | `ShipmentOrderResponse[]` `{ orderId, orderNumber, status, userEmail, shippingAddress, shippingCity, itemCount, grandTotal }` — paid/handled orders not yet on a van |
| GET | `/api/admin/shipments` | `status?` = `PLANNING` \| `DISPATCHED` | `ShipmentResponse[]` `{ id, vanLabel, city, capacity, status, orders[], loadedCount, createdAt, dispatchedAt }` |
| GET | `/api/admin/shipments/{id}` | – | `ShipmentResponse` |
| POST | `/api/admin/shipments` | `{ vanLabel, city?, capacity? (default 12) }` | `201` `ShipmentResponse` |
| POST | `/api/admin/shipments/{id}/orders/{orderId}` | – | `ShipmentResponse` — loads an order; the van's city locks to the first order's city |
| DELETE | `/api/admin/shipments/{id}/orders/{orderId}` | – | `ShipmentResponse` — unloads |
| PATCH | `/api/admin/shipments/{id}/capacity` | `{ capacity (≥1) }` | `ShipmentResponse` |
| POST | `/api/admin/shipments/{id}/dispatch` | – | `ShipmentResponse` — every loaded order becomes `SHIPPED`; van becomes `DISPATCHED` |
| DELETE | `/api/admin/shipments/{id}` | – | `{ message }` — cancels the van; orders return to the unassigned pool |

## Audit — `/api/admin/audit` (Staff+Admin)

| Method | Path | Query | Returns |
|---|---|---|---|
| GET | `/api/admin/audit/orders/{orderId}` | – | `OrderAuditEntry[]` `{ id, actorId, action, fromStatus, toStatus, details, createdAt }` |
| GET | `/api/admin/audit/user-actions` | `userId?`, `role?` = `CUSTOMER`\|`STAFF`\|`ADMIN`, `page`, `size` | page of `UserActionEntry` `{ id, userId, userEmail, userRole, action, details, createdAt }`, newest first. The three user fields are `null` for guests and deleted accounts. Every recorded action is listed in [FUNCTIONS.md](FUNCTIONS.md#audit) |

---

# Admin only

## Product management — `/api/admin/products` (Admin)

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/admin/products` | `page`, `size` | page of `ProductResponse` (incl. inactive) |
| GET | `/api/admin/products/low-stock` | – | `ProductResponse[]` at or below their low-stock level, emptiest first |
| POST | `/api/admin/products` | `{ sku, name, description?, price, slotQuantity, active?, categoryId?, lowStockThreshold? }` | `201` `ProductResponse` |
| PUT | `/api/admin/products/{id}` | same as POST | `ProductResponse` |
| DELETE | `/api/admin/products/{id}` | – | `{ message }` — if the product is in any order, it is deactivated instead of deleted; `message` says which |
| PATCH | `/api/admin/products/{id}/slot` | `{ quantity (≥0) }` | `ProductResponse` — **set** absolute stock |
| POST | `/api/admin/products/{id}/reslot` | `{ quantity (≥0) }` | `ProductResponse` — **add** stock (restock) |
| POST | `/api/admin/products/{id}/images` | `multipart/form-data`: `file`, `sortOrder?` | `201` `ProductImageResponse` `{ id, imageUrl, sortOrder }` — images only, up to 5 MB each and 5 per product |
| DELETE | `/api/admin/products/{id}/images/{imageId}` | – | `{ message }` |
| PUT | `/api/admin/products/{id}/images/order` | `{ imageIds: [ ... ] }` | `ProductImageResponse[]` — reorders |

Uploaded images are served from `/uploads/**` (Public).

`lowStockThreshold` is 5 if left out when creating, and unchanged if left out when updating. Leaving out
`categoryId` means no category.

---

## Category management — `/api/admin/categories` (Admin)

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/admin/categories` | `{ name }` | `201` `{ id, name }`; `409` if the name is used |
| PUT | `/api/admin/categories/{id}` | `{ name }` | `{ id, name }` |
| DELETE | `/api/admin/categories/{id}` | – | `{ message }` — its products are kept, without a category |

---

## Promotion management — `/api/admin/promotions` (Admin)

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/admin/promotions` | `page`, `size` | page of `PromotionResponse` `{ id, code, name, description, discountType, discountValue, startsAt, endsAt, active, currentlyValid, productIds[] }` |
| GET | `/api/admin/promotions/{id}` | – | `PromotionResponse` |
| POST | `/api/admin/promotions` | `{ code, name, description?, discountType (PERCENTAGE\|FIXED), discountValue, startsAt?, endsAt?, active? }` | `201` `PromotionResponse` |
| PUT | `/api/admin/promotions/{id}` | same as POST | `PromotionResponse` |
| DELETE | `/api/admin/promotions/{id}` | – | `{ message }` — if an order used it, it is deactivated instead of deleted; `message` says which |
| POST | `/api/admin/promotions/{id}/products/{productId}` | – | `PromotionResponse` — target the promo at a product |
| DELETE | `/api/admin/promotions/{id}/products/{productId}` | – | `PromotionResponse` |
| POST | `/api/admin/promotions/{id}/notify` | – | `{ message, recipients }` — queues a broadcast notification to all customers |

An empty `productIds` means the promo applies to the whole cart.

## Refund review — `/api/admin/refunds` (Admin)

| Method | Path | Body / Query | Returns |
|---|---|---|---|
| GET | `/api/admin/refunds` | `status?` = `PENDING`\|`APPROVED`\|`REJECTED`, `page`, `size` | page of `RefundResponse` |
| POST | `/api/admin/refunds/{id}/approve` | `{ note? }` | `RefundResponse` — order → `REFUNDED`, stock restored, payment → `REFUNDED` (records only; no money is sent back) |
| POST | `/api/admin/refunds/{id}/reject` | `{ note? }` | `RefundResponse` |

## Payment reconciliation — `/api/admin/payments` (Admin)

| Method | Path | Returns |
|---|---|---|
| GET | `/api/admin/payments/reconcile` | `{ paidOrdersWithoutSuccessfulPayment[], successfulPaymentsWithUnpaidOrders[], consistent }` |

## User management — `/api/admin/users` (Admin)

| Method | Path | Query | Returns |
|---|---|---|---|
| GET | `/api/admin/users` | `page`, `size` | page of `UserResponse` (all accounts) |
| POST | `/api/admin/users/{id}/disable` | – | `UserResponse` — blocks the account immediately, including existing logins |

## Reports — `/api/admin/reports` (Admin)

Every endpoint takes `?format=json` (default) `| csv | pdf`. `csv`/`pdf` download a file.
Dates include both the start and end day. Only paid orders count; refunded ones are left out.

| Method | Path | Query | JSON shape |
|---|---|---|---|
| GET | `/api/admin/reports/sales/daily` | `start`, `end` (ISO date), `format?` | `[ { day, orderCount, revenue } ]` |
| GET | `/api/admin/reports/sales/monthly` | `year`, `format?` | `[ { month, orderCount, revenue } ]` |
| GET | `/api/admin/reports/products` | `start`, `end`, `format?` | `[ { productId, productName, unitsSold, sales } ]` |
| GET | `/api/admin/reports/top-products` | `start`, `end`, `limit? (5)`, `format?` | `[ { productId, productName, unitsSold, sales } ]` |
| GET | `/api/admin/reports/revenue` | `start`, `end`, `format?` | `{ orderCount, gross, discounts, net }` |

---

## Background jobs (no endpoint)

The scheduler runs these automatically:

| Job | Runs | Effect |
|---|---|---|
| Payment timeout | every 5 min | payments unfinished after 30 min → `TIMEOUT`, stock reservation released; the order can still be retried |
| Reservation expiry | every 5 min | reservations older than 30 min are released |
| Abandoned cart | every hour | reminds registered users whose cart has been untouched for 24 hours |

---

## Worked example: buy something

Needs the app running locally with the demo accounts. Values in responses will differ.

**1. Log in** and copy `accessToken` from the response.

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"customer@gammashop.local","password":"Customer123!"}'
```

```json
{ "accessToken": "eyJ...", "refreshToken": "5f0c...", "tokenType": "Bearer",
  "user": { "id": 3, "email": "customer@gammashop.local", "role": "CUSTOMER", "enabled": true } }
```

The `user` object is shortened here. In the next steps, replace `<token>` with your access token.

**2. Add a product to the cart**

```bash
curl -X POST http://localhost:8080/api/cart/items \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"productId":1,"quantity":2}'
```

```json
{ "cartId": 1, "subtotal": 99.8, "updatedAt": "2026-12-31T15:30:00",
  "items": [ { "productId": 1, "productName": "Gamma T-Shirt", "unitPrice": 49.9, "quantity": 2, "lineTotal": 99.8 } ] }
```

**3. Place the order** and note its `id`. `WELCOME10` is a sample code that expires 90 days after the
database was created.

```bash
curl -X POST http://localhost:8080/api/orders \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"promotionCode":"WELCOME10","shippingAddress":"1 Jalan Contoh","shippingCity":"Kuala Lumpur"}'
```

```json
{ "id": 1, "orderNumber": "ORD-20261231-7KQ2MX", "status": "PENDING_PAYMENT",
  "subtotal": 99.8, "discountTotal": 9.98, "grandTotal": 89.82, "promotionCode": "WELCOME10" }
```

The response is shortened here.

**4. Start the payment** and note the `intentId`.

```bash
curl -X POST http://localhost:8080/api/payments/intent/1 -H "Authorization: Bearer <token>"
```

**5. Pay** with the mock gateway. The order becomes `PAID`.

```bash
curl -X POST "http://localhost:8080/api/mock-gateway/pay/<intentId>/complete?outcome=success"
```

These commands are for Git Bash, macOS or Linux. On Windows PowerShell, use Swagger UI or Postman instead.
