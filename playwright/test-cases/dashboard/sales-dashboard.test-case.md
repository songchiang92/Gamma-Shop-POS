# Sales dashboard

The admin overview of sales and stock.

| | |
|---|---|
| **Script** | [`tests/dashboard/sales-dashboard.spec.js`](../../tests/dashboard/sales-dashboard.spec.js) |
| **Role** | Admin |
| **Before you start** | There is at least one paid order today. |

## TC-DASHBOARD-01 totals and top products

**Steps**

1. Log in as an admin and open Dashboard

**Expected result**

- Revenue and Paid orders include today's order
- Average order is revenue divided by orders
- The best-selling products are listed

## TC-DASHBOARD-02 read one day from the chart

**Steps**

1. Open Dashboard
2. Point at the last day of the chart
3. Click Show as a table

**Expected result**

- A box shows that day's revenue and orders
- The first row of the table shows the same revenue

## TC-DASHBOARD-03 change the period

**Steps**

1. Open Dashboard and click Show as a table
2. Choose Last 7 days

**Expected result**

- The table goes from 30 days to 7

## TC-DASHBOARD-04 lists products that are low on stock

**Steps**

1. Create a product with stock 2 and alert level 3, and one with stock 4 and alert level 3
2. Open Dashboard
3. Click Manage products

**Expected result**

- Only the first product is under Low on stock now
- The Products page opens
