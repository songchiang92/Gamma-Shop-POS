# Gamma Shop: Playwright tests

Browser tests, in JavaScript, for every function of the shop. They use the real UI, API and
database, and take screenshots along the way so you can see what each action changes.

## Run the tests

First time only:

```bash
npm install
npm run install:browsers
```

**Recommended: on a temporary database.** This builds and starts the app, runs the tests, then
stops the app and deletes the temporary database. Your own shop data is not touched.

```bash
npm run test:isolated                       # everything
npm run test:isolated -- tests/cart         # one feature
npm run test:isolated -- -g TC-CART-01      # one test case
```

It needs MySQL running, `gamma-shop-api/.env.properties` (see the API README), and ports 8080
and 5173 free, so stop the API and UI first.

GitHub runs the same command on every pull request to `main` (`.github/workflows/ci.yml`). If a test
fails there, the report and screenshots are attached to the run for 7 days as `playwright-report`.

**On an app you already started.** Useful for watching or debugging. The test customers, orders,
products and vans stay in that database, and one test sends a promotion notice to every customer
in it, so never point this at a live shop.

```bash
npm test                                    # everything, no browser window
npm run test:headed -- tests/orders         # watch one feature
npm run test:ui                             # Playwright's interactive mode
```

The API limits logins to 30 a minute. The helpers wait when they reach the limit, but logins made
on screen can fail, so start the API with `AUTH_REQUESTS_PER_MINUTE=1000` for a full run.

| Setting | Default | Meaning |
|---|---|---|
| `BASE_URL` | `http://localhost:5173` | Where the UI is |
| `API_URL` | `http://localhost:8080` | Where the API is. The UI itself always uses port 8080 |
| `WORKERS` | 1 (`test:isolated`: up to 6) | How many tests run at once |
| `STEP_DELAY_MS` | 300 (`test:isolated`: 50) | Pause after each click or entry |

## See the results

- `npm run report` opens the report, with each test's screenshots in order.
- The same pictures are in `screenshots/<feature>/<file>/<test>/`, numbered in order.
- A failed test also has a video and a trace in `test-results/`. After a failed
  `test:isolated` run, `test-results/api.log` holds the API's log.
- The end of a run lists any API endpoints that no test used.

Screenshots are taken:

- **before moving to another page** (`before-nav-to-cart`),
- **before and after a change** (`before-cancel`, `after-cancel`),
- at the end of every test (`final-screen`).

Each run replaces the pictures of the tests it runs. None of this output is committed to Git.

## What is tested

The steps and expected results of every test are written out in [`test-cases/`](test-cases/README.md),
one document per script. Both use the same IDs, such as `TC-CART-01`.

| Folder in `tests/` | Role | Functions |
|---|---|---|
| `auth` | everyone | Register, duplicate email, log in per role, wrong password, log out, reset password, guest cart kept after registering, session renewal, disabled account signed out |
| `shop` | everyone | Search by name and SKU, filter by price and stock, details popup, out-of-stock products, light/dark mode |
| `cart` | customer | Change quantity, remove item, clear cart, check stock, promotion code, total preview, required address, place order |
| `orders` | customer | List, details, cancel and release stock |
| `payments` | customer, admin | Pay, failed payment and retry, reconcile |
| `profile` | customer | Update profile, notifications, delete account, account with orders disabled instead |
| `order-queue` | staff | Filter, pending only, refresh, assign, every status, refused status change, cancel, correct address, notes, invoice PDF |
| `shipments` | staff | Create van, load, select by city, capacity, remove order, dispatch and history, cancel van |
| `audit` | staff | Order history, user actions by person or role, older entries, and that every action of customers, staff, admins and guests is recorded |
| `products` | admin | Create, edit, duplicate SKU, set and add stock, photos, delete, hide a product that was ordered, low-stock alerts |
| `categories` | admin, everyone | Add, rename, delete, duplicate name, filter the shop |
| `reviews` | customer, everyone, admin | Write, change and delete, who may write, reading without an account, removal by an admin |
| `dashboard` | admin | Totals, chart, table, period, top products, low stock |
| `promotions` | admin | Create, edit, add and remove products, notify customers, delete |
| `refunds` | customer, admin | Request, approve, reject |
| `reports` | admin | All five reports, top-product limit, CSV and PDF export |
| `access-control` | all | Menu for each role, disable an account |
| `journeys` | all | One order from registration to refund, across all roles |
| `api-only` | n/a | API functions that have no screen, and refusal of callers without the right role. No screenshots, like `every-action-is-recorded` in `audit` |

Not tested: the scheduled background jobs, email sending, and a payment message signed
correctly by an outside gateway (only a wrongly signed one; the mock gateway covers success).

## Where things are

```
playwright/
├── test-cases/<feature>/*.test-case.md   the written test cases, one per script
├── tests/<feature>/*.spec.js   the scripts
├── pages/*.js                  one file per screen: its buttons, fields and actions
├── utils/
│   ├── fixtures.js             shot(), change(), openAs()
│   ├── apiClient.js            prepares data quickly (a paid order, a loaded van, ...)
│   ├── safeAction.js           checks a control is ready before using it
│   └── coverage.js             records which API endpoints were used
└── scripts/
    ├── run-isolated.js         the temporary-database run
    └── check-test-cases.js     checks that tests and test cases match
```

**Tests never look up a button or field themselves; that belongs in `pages`.** When a screen
changes, you update its one file in `pages` and the tests stay the same.

| Screen | Page file |
|---|---|
| Header and menu (shared by all) | `BasePage.js` |
| Log in, register, guest, forgot password | `AuthPage.js` |
| Browse products | `ShopPage.js` |
| Cart & checkout | `CartPage.js` |
| My orders | `OrdersPage.js` |
| Profile & notifications | `ProfilePage.js` |
| Order queue | `OrderQueuePage.js` |
| Shipments | `ShipmentsPage.js` |
| Audit log | `AuditPage.js` |
| Dashboard | `DashboardPage.js` |
| Access control | `AccessControlPage.js` |
| Products | `ProductsPage.js` |
| Promotions | `PromotionsPage.js` |
| Payments | `PaymentsPage.js` |
| Refunds | `RefundsPage.js` |
| Reports | `ReportsPage.js` |

## Add a test

1. Give the control a `data-testid` in the UI. For repeated rows, end it with the id.
2. Add the control or action to its file in `pages`.
3. Write the test in the folder of its feature, with the next free test case ID:

```js
const { test, expect } = require('../../utils/fixtures')
const { OrdersPage } = require('../../pages/OrdersPage')
const { pendingOrder } = require('../../utils/apiClient')

test('TC-ORDERS-03 cancel an unpaid order', async ({ page, shot, openAs, change }) => {
  const { customer, order } = await pendingOrder()  // prepare
  const orders = new OrdersPage(page, shot)
  await openAs(customer)                            // open the app logged in
  await orders.navTo('orders', 'My orders')         // screenshot, then change page
  await orders.openDetails(order.id)
  await change('cancel', () => orders.cancelOrder(order.id))  // before and after pictures
  await expect(orders.detail(order.id)).toContainText('CANCELLED')
})
```

4. Describe it under the same ID and title in `test-cases`, then run `npm run check:test-cases`.

Let each test create its own data, because tests run at the same time in any order.
Confirmation prompts are accepted automatically.
