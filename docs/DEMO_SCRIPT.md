# Gamma Shop: 5-minute demo

One tumbler, from the shop to the van, seen by a customer, a staff member and an admin.

## Before people arrive

1. Make sure MySQL is running, and close the shop's API and UI if they are open.
2. Double-click `start-demo.cmd` in the project folder. Wait for **Gamma Shop demo is ready**.
3. Open http://localhost:5173. If somebody is still logged in, click **Log out**.
4. Keep `docs/process-walkthrough.html` open in another tab. If anything fails, show the pictures.

Every start gives the same fresh shop: 20 products, 90 days of orders, and vans half loaded. It has
its own database, so your real shop data is never touched.

| Role | Email | Password | Who they are |
|---|---|---|---|
| Customer | `customer@gammashop.local` | `Customer123!` | Nadia |
| Staff | `staff@gammashop.local` | `Staff123!` | Ravi |
| Admin | `admin@gammashop.local` | `Admin123!` | Elaine |

## 1. Nadia buys a tumbler (1½ minutes)

| Do | Say |
|---|---|
| Show **Browse products**. Choose the category **Drinkware** and click **Apply**. | "Anyone can browse and fill a cart, even without an account." |
| Log in as the customer. Click the name **Travel Tumbler**. | "Photos, stock and reviews. Only people who received it can review it." |
| Click **Add to cart**, close the popup, and open **Cart & checkout**. | "There are only 6 left. Remember that number." |
| Type `DRINKS15` and click **Apply**, then **Preview totals**. | "15% off drinkware. She sees the final price before ordering." |
| Click **Place order**, then **Details** on the top order and **Pay now**. | "The stock is now reserved for her. This is a test checkout, so no real money moves." |
| Click **Try a declined card**, then **Retry payment** and **Pay**. | "A failed payment doesn't lose the order. She just tries again." |

## 2. Ravi sends it out (1 minute)

| Do | Say |
|---|---|
| Log out, then log in as staff. | "Staff go straight to their work. The new order is at the top." |
| Click **Manage** on the top order and scroll down. Set the status to **PROCESSING**, click **Update status**, then **Mark packed**. | "Nadia is told about every step." |
| Open **Shipments**. Under **Kuala Lumpur**, tick Nadia's order. It has today's date and her address, 12 Jalan Ampang. | "Orders are grouped by city, and each van serves one city." |
| Choose **KL Van 1** and click **Add to van**, then **Dispatch** on that van. Confirm. | "One click, and everything on the van is marked as shipped." |

## 3. Elaine sees the whole business (2 minutes)

| Do | Say |
|---|---|
| Log out, then log in as admin. Switch the period to **Last 90 days**. | "Revenue, orders and best sellers, including the sale we just made." |
| Point at **Low on stock now**. | "The tumbler is on this list because of Nadia's order." |
| Open **Profile & notifications**. | "Elaine also got an alert the moment it ran low." |
| Open **Refunds**, type a note and click **Approve** on the first one. | "The money and the stock are both put back, and the customer sees the note." |
| Open **Payments** and click **Run reconciliation**. | "One click checks every payment against its order." |
| Open **Audit log**. | "Everything we did in the last five minutes is here: who, what and when." |

## If there is time

- **Reviews:** log in as Nadia, open **Gamma Coffee Mug** and post a review. She bought one two weeks ago.
- **Reports:** as admin, open **Reports**, run **Product sales** and click **Export PDF**.
- **Dark mode:** the button at the top right.

## Questions people often ask

- **Is the payment real?** No, it's a test checkout. The shop is ready for a payment provider's
  signed messages, but connecting a real provider still has to be done.
- **Does it send emails?** Notifications show inside the shop. Email is built in but switched off.
- **Is this real customer data?** No. All names, orders and reviews are made up.

## If something goes wrong

| Problem | Do this |
|---|---|
| "Port 8080 is in use" | The normal API or the tests are still running. Stop them and start again. |
| A MySQL message | Start MySQL, or check the password in `gamma-shop-api/.env.properties`. |
| You clicked something wrong | Press Ctrl+C in the black window, then start again for a fresh shop. |
| You want to keep what you did | Start with `start-demo.cmd --keep`. |

## On another computer

It needs Node.js, MySQL 8, JDK 21 and Maven. Copy `gamma-shop-api/env.example.properties` to
`gamma-shop-api/.env.properties` and fill it in (see the API README, step 3). Start the demo once while online,
because the first start downloads what it needs.
