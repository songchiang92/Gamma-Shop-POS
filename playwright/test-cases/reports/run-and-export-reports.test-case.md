# Run and export reports

An admin can see sales figures and download them.

| | |
|---|---|
| **Script** | [`tests/reports/run-and-export-reports.spec.js`](../../tests/reports/run-and-export-reports.spec.js) |
| **Role** | Admin |
| **Before you start** | A completed order for 2 of a product at MYR 12.34 exists. Reports is open, with dates from yesterday to tomorrow. |

## TC-REPORTS-01 run every report

**Steps**

1. Run the daily, monthly, products and revenue reports

**Expected result**

- Each report shows at least one row
- The products report shows 24.68 for the product

## TC-REPORTS-02 limit the top products

**Steps**

1. Open the top products report
2. Set the limit to 1 and run it

**Expected result**

- Exactly one product is listed

## TC-REPORTS-03 export the daily report as CSV and PDF

**Steps**

1. Open the daily report
2. Export it as CSV
3. Export it as PDF

**Expected result**

- `daily-report.csv` downloads with a heading and at least one more line
- A valid PDF downloads

## TC-REPORTS-04 export the monthly report as CSV and PDF

**Steps**

1. Open the monthly report
2. Export it as CSV
3. Export it as PDF

**Expected result**

- `monthly-report.csv` downloads with a heading and at least one more line
- A valid PDF downloads

## TC-REPORTS-05 export the products report as CSV and PDF

**Steps**

1. Open the products report
2. Export it as CSV
3. Export it as PDF

**Expected result**

- `products-report.csv` downloads with a heading and at least one more line
- A valid PDF downloads

## TC-REPORTS-06 export the top report as CSV and PDF

**Steps**

1. Open the top report
2. Export it as CSV
3. Export it as PDF

**Expected result**

- `top-report.csv` downloads with a heading and at least one more line
- A valid PDF downloads

## TC-REPORTS-07 export the revenue report as CSV and PDF

**Steps**

1. Open the revenue report
2. Export it as CSV
3. Export it as PDF

**Expected result**

- `revenue-report.csv` downloads with a heading and at least one more line
- A valid PDF downloads
