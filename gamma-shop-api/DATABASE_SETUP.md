# Database setup with MySQL Workbench

Standalone walkthrough for getting the `gamma_shop` MySQL database running with
**MySQL Workbench**. If you've already done this via the README's quick steps, you don't
need this file — it's the same process explained in more detail, with troubleshooting.

---

## 1. What you need installed

- **MySQL Server 8.x** (the database itself)
- **MySQL Workbench** (the GUI you use to run SQL against it)

Both are installed together by the standard MySQL installer:

- **Windows**: download "MySQL Installer" from https://dev.mysql.com/downloads/installer/,
  run it, choose the **Server only** or **Full** setup type, and make sure
  **MySQL Server** and **MySQL Workbench** are both ticked.
- During install you'll be asked to set a **root password** — remember it, you'll need it
  in step 3 below.
- Leave the port at the default (**3306**) unless something else on your machine is already
  using it.

Once installed, MySQL Server runs as a background Windows service, so it's already running
whenever you open Workbench — you don't start it manually.

---

## 2. Connect to your server in Workbench

1. Open **MySQL Workbench**.
2. On the home screen, under **MySQL Connections**, you should see a tile already created
   by the installer (usually named `Local instance MySQL80`). Click it.
3. Enter the **root password** you set during install when prompted, and tick
   "Save password in vault" so you're not asked every time.
4. You should land on a SQL editor tab connected to your server, with a **Navigator**
   panel on the left listing schemas (probably just the built-in `sys`, `information_schema`,
   etc. at this point — `gamma_shop` doesn't exist yet).

If there's no connection tile at all, click the **+** next to "MySQL Connections" and fill in:

| Field | Value |
|---|---|
| Connection Name | `Local instance` (anything you like) |
| Hostname | `127.0.0.1` |
| Port | `3306` |
| Username | `root` |

Click **Test Connection**, enter the root password, and save.

---

## 3. The database creates itself

You don't run a script. When the API starts, [Flyway](https://documentation.red-gate.com/flyway) creates the `gamma_shop`
database if it's missing, then runs every file in `src/main/resources/db/migration` that this
database hasn't had yet, in number order:

| File | What it does |
|---|---|
| `V1__create_tables.sql` | The original 20 tables, 4 sample products and the `WELCOME10` promotion |
| `V2__add_categories_reviews_and_low_stock.sql` | Categories, reviews and low-stock levels |

So do step 4, start the API, then come back to check the result below.

> **Already have a `gamma_shop` database?** Just start the API. Flyway treats it as version 1, keeps
> all your data and only adds what is new. Back it up first if the data matters
> (Workbench: **Server → Data Export**).
>
> **Is it so old that it has no `shipments` table?** Run `gamma-shop-api/sql/002_add_shipments.sql`
> in Workbench once, before you start the API.

### Changing the database later

Add a new file with the next number, such as `V3__add_supplier.sql`, and restart the API. **Never edit
a file that has already run anywhere**: Flyway notices and the API refuses to start. The table
`flyway_schema_history` shows what has run.

### Verify it worked

In the **Navigator** panel on the left, right-click **Schemas** and choose **Refresh All**.
You should now see a `gamma_shop` schema. Expand it → **Tables** and confirm you see
entries like `users`, `products`, `orders`, `payments`, `refund_requests`, `promotions`,
`carts`, `cart_items`, `order_items`, `notifications`, `shipments`, etc.

You can spot-check the sample data with a quick query — open a new SQL tab
(<kbd>Ctrl</kbd>+<kbd>T</kbd>), make sure `gamma_shop` is the active schema (bold in the
Navigator — double-click it if not), and run:

```sql
SELECT * FROM products;
SELECT * FROM promotions;
```

You should see 4 sample products and the `WELCOME10` promotion row.

> **Note:** the three demo user accounts (`admin@gammashop.local`, `staff@gammashop.local`,
> `customer@gammashop.local`) are **not** in these files — they're created by the Spring
> Boot app itself the first time it starts, because their passwords need to be hashed with
> BCrypt by Java code, not SQL. `SELECT * FROM users;` will be empty until you run the app
> at least once with `app.seed.enabled: true` (the default).

---

## 4. Point the backend at this database

In `gamma-shop-api`, copy `env.example.properties` to `.env.properties` (git-ignored) and set your
root password there, along with the two secrets the file describes:

```properties
DB_PASSWORD=the-password-you-set-in-step-2
```

If you created a different MySQL user instead of using `root`, set `DB_USERNAME` as well
and use its password here instead — just make sure that user has full privileges on the `gamma_shop` database
(`GRANT ALL PRIVILEGES ON gamma_shop.* TO 'youruser'@'localhost';` run in a Workbench SQL
tab, then `FLUSH PRIVILEGES;`).

Once this is set, starting the Spring Boot app (see the main `README.md`) creates or
updates the database, seeds the three demo accounts, and you're ready to log in.

---

## 5. Re-running or resetting the database

- **Full reset**: stop the API, run `DROP DATABASE gamma_shop;` in Workbench, then start the API. This
  permanently deletes all orders, products and users; the sample data and demo accounts come back.
- **Just want to clear data, not structure**: instead of the full script, you can run
  targeted `DELETE FROM <table>;` statements in Workbench — but respect foreign key order
  (e.g. delete `order_items` before `orders`, `cart_items` before `carts`) or temporarily
  run `SET FOREIGN_KEY_CHECKS = 0;` before and `SET FOREIGN_KEY_CHECKS = 1;` after.
- **Inspecting data while the app is running** is completely safe — Workbench queries
  (`SELECT`) don't conflict with the running Spring Boot app. Avoid running `DROP DATABASE`
  or schema changes while the app is connected to it.

---

## 6. Troubleshooting

| Symptom | Fix |
|---|---|
| `Access denied for user 'root'@'localhost'` (in Workbench or the app) | Wrong password. Re-check what you set during MySQL install, or reset it via MySQL Installer → Reconfigure. |
| Workbench can't connect at all / "Can't connect to MySQL server" | The MySQL80 service isn't running. Open Windows **Services** (`services.msc`), find **MySQL80**, and start it. |
| `Access denied for user ... to database 'gamma_shop'` when the app starts | Your MySQL user may not create or change the database. Grant it the privileges in step 4. |
| `Validate failed: Migrations have failed validation` | A file in `db/migration` was edited after it ran. Restore it and put your change in a new file. |
| `Unknown column` or `Table ... doesn't exist` while Flyway runs | The database is older than version 1. See the `shipments` note in step 3. |
| `Public Key Retrieval is not allowed` | Only relevant to the app's JDBC connection, not Workbench — make sure `allowPublicKeyRetrieval=true` stays in the `spring.datasource.url` in `application.yml` (it's there by default). |
| `Detected failed migration` | A new migration stopped halfway. Fix the file, undo what it had already changed, delete its row from `flyway_schema_history`, and restart. |
| Port 3306 already in use by another MySQL install | Either stop the other instance, or install this one on a different port and update both the Workbench connection and `spring.datasource.url` (`jdbc:mysql://localhost:<port>/gamma_shop...`) to match. |
| Tables exist but `products` is empty | The database was made by hand before Flyway, without the sample data. Add products in the UI, or do a full reset. |

---

## 7. Quick reference

| Setting | Value |
|---|---|
| Database name | `gamma_shop` |
| Default host | `localhost` (`127.0.0.1`) |
| Default port | `3306` |
| Database changes | `gamma-shop-api/src/main/resources/db/migration/` |
| App config to update | `gamma-shop-api/.env.properties` → `DB_PASSWORD` (host/port: `spring.datasource.url` in `application.yml`) |
| Demo accounts location | Created by the app on first run, not by SQL (see `config/DataSeeder.java`) |
