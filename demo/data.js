/**
 * The demo shop: products with pictures, customers, 90 days of orders, vans, refunds and reviews.
 * Dates are counted back from now, and the "random" choices are the same on every run.
 */
const fs = require('fs')
const path = require('path')
const { picture } = require('./pictures')

const CATEGORIES = ['Clothing', 'Drinkware', 'Bags', 'Stationery', 'Tech']

// sku, name, description, price, stock now, alert level, category, popularity, picture, colour, shade, background.
// The first four already exist: they are the sample products of a new database.
const PRODUCTS = [
  ['TSHIRT-001', 'Gamma T-Shirt', 'Soft cotton t-shirt with the Gamma logo. Unisex fit.', 49.9, 100, 10, 'Clothing', 9, 'tshirt', '#2f6fdf', '#1f4fa6', '#dfe9fb'],
  ['MUG-001', 'Gamma Coffee Mug', 'Ceramic mug, 350ml. Dishwasher and microwave safe.', 25, 48, 10, 'Drinkware', 10, 'mug', '#d9482b', '#a83219', '#fbe5dd'],
  ['BOTTLE-001', 'Gamma Water Bottle', 'Insulated stainless steel, 750ml. Keeps drinks cold for 24 hours.', 79, 32, 8, 'Drinkware', 8, 'bottle', '#1d8a74', '#136454', '#dcf1ec'],
  ['CAP-001', 'Gamma Cap', 'Adjustable baseball cap. One size fits all.', 35.5, 60, 10, 'Clothing', 5, 'cap', '#33415c', '#212c41', '#e3e7ee'],
  ['HOODIE-001', 'Gamma Hoodie', 'Warm fleece hoodie with a front pocket.', 129, 24, 6, 'Clothing', 5, 'hoodie', '#6a4bc4', '#4c3394', '#e9e3f9'],
  ['SOCKS-001', 'Striped Crew Socks', 'Two pairs in a pack. Cotton blend.', 19.9, 85, 15, 'Clothing', 6, 'socks', '#e0a21b', '#b57f0c', '#fbf0d5'],
  ['TUMBLER-001', 'Travel Tumbler', 'Leak-proof 500ml tumbler that fits most cup holders.', 59, 6, 5, 'Drinkware', 6, 'tumbler', '#c93a6b', '#982449', '#fae0e9'],
  ['GLASS-001', 'Iced Coffee Glasses', 'Set of two 400ml glasses.', 45, 0, 5, 'Drinkware', 3, 'glasses', '#9a6238', '#6f4322', '#f0e4d8'],
  ['TOTE-001', 'Canvas Tote Bag', 'Heavy cotton canvas. Holds up to 10kg.', 39, 55, 10, 'Bags', 8, 'tote', '#e8d9b8', '#8f6f33', '#cfe0d6'],
  ['BACKPACK-001', 'Everyday Backpack', 'Water-resistant, 20 litres, with a padded laptop pocket.', 189, 2, 5, 'Bags', 4, 'backpack', '#2b7a9e', '#1c5873', '#dcecf3'],
  ['SLEEVE-001', 'Laptop Sleeve 14"', 'Padded sleeve for laptops up to 14 inches.', 69, 28, 5, 'Bags', 4, 'sleeve', '#5b6472', '#3f4754', '#e6e8ec'],
  ['POUCH-001', 'Zip Pouch', 'For cables, pens and small things.', 29, 44, 8, 'Bags', 5, 'pouch', '#d86a2f', '#a94c1b', '#fbe8dc'],
  ['NOTEBOOK-001', 'Dotted Notebook A5', '160 dotted pages that lie flat when open.', 28, 90, 15, 'Stationery', 9, 'notebook', '#25805a', '#175b3e', '#def0e7'],
  ['PENS-001', 'Gel Pen Set', 'Four quick-dry 0.5mm pens.', 18, 120, 20, 'Stationery', 8, 'pens', '#3b62c9', '#28468f', '#e2e9fa'],
  ['CALENDAR-001', 'Desk Calendar', 'Twelve months on a sturdy stand.', 22, 3, 5, 'Stationery', 4, 'calendar', '#cf3f3f', '#9c2a2a', '#f9e1e1'],
  ['STICKER-001', 'Sticker Pack', 'Three waterproof vinyl stickers.', 12, 150, 20, 'Stationery', 7, 'stickers', '#e0564a', '#2f6fdf', '#f5ead6'],
  ['EARBUDS-001', 'Wireless Earbuds', 'Up to 24 hours of listening with the charging case.', 159, 18, 5, 'Tech', 5, 'earbuds', '#f4f5f7', '#c3c9d2', '#cdd9ec'],
  ['POWER-001', 'Power Bank 10,000mAh', 'Charges two devices at once.', 99, 22, 5, 'Tech', 5, 'powerbank', '#2f3542', '#1b202a', '#e2e5ea'],
  ['CABLE-001', 'USB-C Cable 2m', 'Braided cable, up to 60W.', 25, 75, 15, 'Tech', 8, 'cable', '#17877f', '#0f5f59', '#daf0ee'],
  ['STAND-001', 'Phone Stand', 'Adjustable aluminium stand for phones and small tablets.', 35, 40, 8, 'Tech', 5, 'stand', '#7a52c7', '#573796', '#ebe4f8'],
].map(([sku, name, description, price, stock, alert, category, popularity, ...art], i) => ({
  id: i + 1, sku, name, description, price, stock, alert, category, popularity, art,
}))

const CITIES = [['Kuala Lumpur', '50450'], ['Petaling Jaya', '46000'], ['Shah Alam', '40000'], ['George Town', '10200'], ['Johor Bahru', '80000']]
const STREETS = ['Jalan Melati', 'Jalan Kenanga', 'Jalan Cempaka', 'Jalan Seroja', 'Jalan Mawar']
const NAMES = ['Aisyah Rahman', 'Wei Ling Tan', 'Arjun Nair', 'Farah Idris', 'Jason Lim', 'Priya Menon', 'Hafiz Ismail',
  'Mei Yee Wong', 'Daniel Lee', 'Nurul Huda', 'Kavitha Raj', 'Adam Yusof', 'Siew Ping Chan', 'Marcus Ong']

const REVIEWS = {
  Clothing: [[5, 'Really comfortable and the colour stayed after washing.'], [4, 'Good quality. Fits slightly large.'], [5, 'Bought a second one for my brother.'], [3, 'Nice, but delivery took a few days.']],
  Drinkware: [[5, 'I use it every day at work.'], [5, 'Looks even better in person.'], [4, 'Good size and easy to clean.'], [4, 'Well packed, arrived in one piece.']],
  Bags: [[5, 'Strong and roomy.'], [4, 'Good value for the price.'], [5, 'Exactly what I needed for the office.'], [3, 'Good bag, but I wanted more colours.']],
  Stationery: [[5, 'Lovely to write with.'], [4, 'Great little gift.'], [5, 'Will order again.'], [4, 'Simple and well made.']],
  Tech: [[5, 'Works perfectly.'], [4, 'Does the job and feels solid.'], [5, 'Very happy with it.'], [3, 'Good, but the box was dented.']],
}

const ADMIN = 1
const STAFF = 2
const CUSTOMER = 3
const STAFF_2 = 4
const FIRST_CUSTOMER = 5

/** Small fixed-seed random generator, so every reset gives the same shop. */
function randomFrom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pad = (n) => String(n).padStart(2, '0')
const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const stamp = (d) => d.toISOString().slice(0, 19).replace('T', ' ') // the app keeps its times in UTC
const value = (v) =>
  v === null || v === undefined ? 'NULL'
    : v instanceof Date ? `'${stamp(v)}'`
      : typeof v === 'number' ? String(v)
        : `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`
const insert = (table, columns, rows) =>
  rows.length ? `INSERT INTO ${table} (${columns}) VALUES\n${rows.map((row) => `(${row.map(value).join(', ')})`).join(',\n')};\n` : ''
const cents = (n) => Math.round(n * 100) / 100

/** Builds the SQL. Runs on a new database that already has its tables, sample products and demo accounts. */
function demoSql(now = new Date()) {
  const random = randomFrom(2024)
  const pick = (list) => list[Math.floor(random() * list.length)]
  const minutesAfter = (date, minutes) => new Date(Math.min(date.getTime() + minutes * 60000, now.getTime()))
  const minutesAgo = (minutes) => new Date(now.getTime() - minutes * 60000)

  const customers = NAMES.map((name, i) => {
    const [city, postcode] = CITIES[i % CITIES.length]
    return { id: FIRST_CUSTOMER + i, name, email: `${name.toLowerCase().replace(/ /g, '.')}@example.com`, city, address: `${3 + i * 4} ${STREETS[i % STREETS.length]}, ${postcode}` }
  })
  const demoCustomer = { id: CUSTOMER, name: 'Nadia Hassan', city: 'Kuala Lumpur', address: '12 Jalan Ampang, 50450' }

  const orders = []
  const vans = []
  const trail = [] // order history
  const actions = [] // user actions
  const payments = []
  const refunds = []
  const notes = []
  const reviews = []
  const notices = []
  const staffFor = (order) => (order.id % 3 ? STAFF : STAFF_2)

  function basket(size) {
    const total = PRODUCTS.reduce((sum, p) => sum + p.popularity, 0)
    const chosen = new Map()
    while (chosen.size < size) {
      let r = random() * total
      const product = PRODUCTS.find((p) => (r -= p.popularity) < 0) ?? PRODUCTS[0]
      if (!chosen.has(product)) chosen.set(product, product.price < 50 && random() < 0.35 ? 2 : 1)
    }
    return [...chosen]
  }

  /** Adds an order in its final status, with the history that leads there. */
  function addOrder(customer, at, status, items, promotion = null) {
    const order = { id: orders.length + 1, customer, at, status, items, promotion }
    order.number = `ORD-${day(at).replace(/-/g, '')}-${Array.from({ length: 6 }, () => pick('ABCDEFGHJKMNPQRSTUVWXYZ23456789'.split(''))).join('')}`
    order.subtotal = cents(items.reduce((sum, [p, quantity]) => sum + p.price * quantity, 0))
    order.discount = promotion ? cents(order.subtotal * 0.1) : 0
    order.total = cents(order.subtotal - order.discount)
    order.updated = at
    orders.push(order)

    const log = (actor, action, from, to, details, minutes) => {
      order.updated = minutesAfter(order.updated, minutes)
      trail.push([order.id, actor, action, from, to, details, order.updated])
    }
    log(customer.id, 'ORDER_CREATED', null, 'PENDING_PAYMENT', `Order created with ${items.length} item type(s)`, 0)
    if (status === 'PENDING_PAYMENT') return order
    if (status === 'CANCELLED') {
      log(customer.id, 'ORDER_CANCELLED', 'PENDING_PAYMENT', 'CANCELLED', 'Order cancelled', 12)
      return order
    }
    log(null, 'PAYMENT_SUCCESS', 'PENDING_PAYMENT', 'PAID', 'Payment confirmed by gateway', 2)
    payments.push([order.id, `pi_demo${String(order.id).padStart(28, '0')}`, order.total, 'MYR', status === 'REFUNDED' ? 'REFUNDED' : 'SUCCESS', `gw_demo${order.id}`, 1, at, order.updated])
    const steps = ['PAID', 'PROCESSING', 'PACKED', 'SHIPPED', 'COMPLETED']
    const last = status === 'REFUNDED' ? 4 : steps.indexOf(status)
    const waits = [0, 45, 90, 600, 1500]
    for (let i = 1; i <= last; i++) log(staffFor(order), `STATUS_${steps[i]}`, steps[i - 1], steps[i], 'Set by middle office', waits[i])
    if (last > 0) order.staff = staffFor(order)
    if (status === 'REFUNDED') {
      const reason = pick(['Arrived damaged', 'Wrong colour sent', 'No longer needed'])
      log(customer.id, 'REFUND_REQUESTED', null, null, reason, 1440)
      const asked = order.updated
      log(ADMIN, 'ORDER_REFUNDED', 'COMPLETED', 'REFUNDED', 'Refund approved', 300)
      refunds.push([order.id, customer.id, reason, 'APPROVED', ADMIN, order.updated, 'Approved. Sorry for the trouble.', asked])
    }
    return order
  }

  // ---------- 90 days of orders ----------
  const DAYS = 90
  for (let ago = DAYS - 1; ago >= 0; ago--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago)
    const weekend = [0, 6].includes(date.getDay())
    const count = Math.max(1, Math.round(1.6 + (2.6 * (DAYS - ago)) / DAYS + (weekend ? 1.6 : 0) + (random() - 0.5) * 2.4))
    // today's orders lie between the start of the day (or 8 hours ago) and 20 minutes ago
    const sinceMidnight = (now - date) / 60000
    const times = Array.from({ length: count }, () => {
      const r = random()
      if (ago > 0) return new Date(date.getTime() + (9 * 60 + r * 13 * 60) * 60000)
      return minutesAgo(Math.min(20 + r * 460, sinceMidnight * (0.05 + r * 0.9)))
    }).sort((a, b) => a - b)
    for (const at of times) {
      const r = random()
      const status = ago >= 5 ? (r < 0.05 ? 'CANCELLED' : r < 0.08 ? 'REFUNDED' : 'COMPLETED')
        : ago >= 2 ? (r < 0.6 ? 'SHIPPED' : 'COMPLETED')
          : r < 0.35 ? 'PAID' : r < 0.7 ? 'PROCESSING' : 'PACKED'
      addOrder(pick(customers), at, status, basket(1 + Math.floor(random() * 3)), random() < 0.18 ? 1 : null)
    }
  }

  // enough orders in Kuala Lumpur and Petaling Jaya to fill two vans
  const inCity = (city) => customers.filter((c) => c.city === city)
  inCity('Kuala Lumpur').forEach((c, i) => addOrder(c, minutesAgo(1500 - i * 40), i ? 'PACKED' : 'PROCESSING', basket(2)))
  inCity('Petaling Jaya').slice(0, 2).forEach((c, i) => addOrder(c, minutesAgo(1470 - i * 40), 'PACKED', basket(1)))

  // ---------- the demo customer's own orders ----------
  const product = (sku) => PRODUCTS.find((p) => p.sku === sku)
  const own = (ago, status, ...skus) =>
    addOrder(demoCustomer, minutesAgo(ago * 1440), status, skus.map((sku) => [product(sku), 1]))
  const ownOrders = [
    own(43, 'COMPLETED', 'NOTEBOOK-001', 'PENS-001'),
    own(16, 'COMPLETED', 'MUG-001', 'TOTE-001'), // she can review these live
  ]
  for (const order of ownOrders) {
    notices.push([CUSTOMER, 'customer@gammashop.local', 'ORDER_STATUS_UPDATE', `Order ${order.number} is now COMPLETED`, `Your order ${order.number} moved from SHIPPED to COMPLETED.`, 'LOGGED', order.updated])
  }

  // one order still waiting for payment; its stock stays reserved for the whole demo
  const unpaid = addOrder(customers[4], minutesAgo(9), 'PENDING_PAYMENT', [[product('STAND-001'), 1]])

  // ---------- refunds waiting for the admin ----------
  const waiting = orders.filter((o) => o.status === 'COMPLETED' && o.customer.id !== CUSTOMER && now - o.at > 5 * 864e5).slice(-2)
  waiting.forEach((order, i) => {
    const reason = ['The zip broke after two days', 'Ordered the wrong size'][i]
    const at = minutesAgo(150 - i * 80)
    refunds.push([order.id, order.customer.id, reason, 'PENDING', null, null, null, at])
    trail.push([order.id, order.customer.id, 'REFUND_REQUESTED', null, null, reason, at])
  })

  // ---------- vans ----------
  for (const [city] of CITIES) {
    const shipped = orders.filter((o) => o.status === 'SHIPPED' && o.customer.city === city)
    if (!shipped.length) continue
    const left = new Date(Math.max(...shipped.map((o) => o.updated.getTime())))
    const van = { id: vans.length + 1, label: `${city} van`, city, capacity: 12, status: 'DISPATCHED', at: minutesAfter(left, -90), left }
    vans.push(van)
    shipped.slice(0, 12).forEach((o) => { o.van = van.id })
  }
  const nextVan = (label, city, capacity, max) => {
    const van = { id: vans.length + 1, label, city, capacity, status: 'PLANNING', at: minutesAgo(35), left: null }
    vans.push(van)
    orders.filter((o) => ['PROCESSING', 'PACKED'].includes(o.status) && o.customer.city === city).slice(0, max).forEach((o) => { o.van = van.id })
  }
  nextVan('KL Van 1', 'Kuala Lumpur', 6, 3)
  nextVan('PJ Van 1', 'Petaling Jaya', 4, 2)

  // ---------- staff notes ----------
  orders.filter((o) => ['PAID', 'PROCESSING', 'PACKED'].includes(o.status)).slice(0, 2).forEach((order, i) => {
    const at = minutesAfter(order.updated, 10)
    notes.push([order.id, STAFF, ['Customer asked for delivery after 5pm.', 'Gift: please leave out the receipt.'][i], at])
    trail.push([order.id, STAFF, 'NOTE_ADDED', null, null, 'Note added', at])
  })

  // ---------- reviews: one per customer and product, only for completed orders ----------
  const reviewed = new Set()
  for (const order of orders.filter((o) => o.status === 'COMPLETED' && o.customer.id !== CUSTOMER)) {
    for (const [p] of order.items) {
      const key = `${p.id}-${order.customer.id}`
      if (reviewed.has(key) || random() > 0.4) continue
      reviewed.add(key)
      const [rating, text] = pick(REVIEWS[p.category])
      const comment = reviewed.has(`${p.id}-${text}`) ? null : text // no two alike on one product
      reviewed.add(`${p.id}-${text}`)
      const at = minutesAfter(order.updated, 600 + random() * 2000)
      reviews.push([p.id, order.customer.id, rating, comment, at, at])
      actions.push([order.customer.id, 'WRITE_REVIEW', `${p.name}: ${rating} of 5`, at])
    }
  }

  // ---------- who did what, for the audit log ----------
  for (const order of orders.filter((o) => now - o.at < 14 * 864e5)) {
    const before = (minutes) => new Date(order.at.getTime() - minutes * 60000)
    actions.push([order.customer.id, 'LOGIN', 'User logged in', before(9)])
    order.items.forEach(([p, quantity], i) => actions.push([order.customer.id, 'ADD_TO_CART', `${quantity} x ${p.name}`, before(7 - i)]))
    if (!['PENDING_PAYMENT', 'CANCELLED'].includes(order.status)) actions.push([order.customer.id, 'START_PAYMENT', `Order ${order.number}`, minutesAfter(order.at, 1)])
  }
  for (const van of vans) {
    actions.push([STAFF, 'CREATE_VAN', `${van.label}, capacity ${van.capacity}`, van.at])
    const loaded = orders.filter((o) => o.van === van.id)
    loaded.forEach((o) => actions.push([STAFF, 'LOAD_VAN', `Order ${o.number} onto ${van.label}`, minutesAfter(van.at, 5)]))
    if (van.left) actions.push([STAFF, 'DISPATCH_VAN', `${van.label} with ${loaded.length} order(s)`, van.left])
  }
  actions.push([ADMIN, 'LOGIN', 'User logged in', minutesAgo(200)])
  actions.push([ADMIN, 'CREATE_PROMOTION', 'DRINKS15, PERCENTAGE 15', minutesAgo(190)])

  for (const p of PRODUCTS.filter((x) => x.stock <= x.alert)) {
    notices.push([ADMIN, 'admin@gammashop.local', 'LOW_STOCK', `Low stock: ${p.sku}`, `${p.name} has ${p.stock} left. The alert level is ${p.alert}.`, 'LOGGED', minutesAgo(60 + p.id * 7)])
  }

  const opened = new Date(now.getFullYear(), now.getMonth(), now.getDate() - DAYS)
  const byTime = (index) => (a, b) => a[index] - b[index]
  // everybody gets the password of the demo customer
  const person = (id, email, name, role, address, city) =>
    `INSERT INTO users (id, email, password_hash, full_name, address, city, role, enabled, created_at, updated_at) SELECT ${[id, email].map(value).join(', ')}, password_hash, ${[name, address, city, role, 1, opened, opened].map(value).join(', ')} FROM users WHERE id = ${role === 'STAFF' ? STAFF : CUSTOMER};\n`

  return [
    'START TRANSACTION;\n',
    `UPDATE users SET full_name = 'Elaine Goh', created_at = ${value(opened)} WHERE id = ${ADMIN};\n`,
    `UPDATE users SET full_name = 'Ravi Kumar', created_at = ${value(opened)} WHERE id = ${STAFF};\n`,
    `UPDATE users SET full_name = ${value(demoCustomer.name)}, address = ${value(demoCustomer.address)}, city = ${value(demoCustomer.city)}, created_at = ${value(opened)} WHERE id = ${CUSTOMER};\n`,
    person(STAFF_2, 'sofia@gammashop.local', 'Sofia Karim', 'STAFF', null, null),
    ...customers.map((c) => person(c.id, c.email, c.name, 'CUSTOMER', c.address, c.city)),
    insert('categories', 'id, name', CATEGORIES.map((name, i) => [i + 1, name])),
    ...PRODUCTS.map((p) => {
      const set = `name = ${value(p.name)}, description = ${value(p.description)}, price = ${p.price}, slot_quantity = ${p.stock}, low_stock_threshold = ${p.alert}, category_id = ${CATEGORIES.indexOf(p.category) + 1}`
      return p.id <= 4
        ? `UPDATE products SET sku = ${value(p.sku)}, ${set} WHERE id = ${p.id};\n`
        : `INSERT INTO products SET id = ${p.id}, sku = ${value(p.sku)}, active = 1, created_at = ${value(opened)}, updated_at = ${value(opened)}, ${set};\n`
    }),
    insert('product_images', 'product_id, image_url, sort_order, created_at', PRODUCTS.map((p) => [p.id, `/uploads/products/${p.sku}.svg`, 0, opened])),
    insert('promotions', 'id, code, name, description, discount_type, discount_value, starts_at, ends_at, active, created_at', [
      [2, 'DRINKS15', 'Drinkware week', '15% off mugs, bottles and glasses', 'PERCENTAGE', 15, minutesAgo(190), minutesAgo(-7 * 1440), 1, minutesAgo(190)],
      [3, 'SAVE20', 'RM20 off', 'RM20 off your order', 'FIXED', 20, opened, minutesAgo(-30 * 1440), 1, opened],
    ]),
    insert('product_promotions', 'promotion_id, product_id', PRODUCTS.filter((p) => p.category === 'Drinkware').map((p) => [2, p.id])),
    insert('shipments', 'id, van_label, city, capacity, status, created_by, created_at, dispatched_at', vans.map((v) => [v.id, v.label, v.city, v.capacity, v.status, STAFF, v.at, v.left])),
    insert('orders', 'id, order_number, user_id, status, subtotal, discount_total, grand_total, promotion_id, assigned_staff_id, shipping_address, shipping_city, shipment_id, created_at, updated_at',
      orders.map((o) => [o.id, o.number, o.customer.id, o.status, o.subtotal, o.discount, o.total, o.promotion, o.staff, o.customer.address, o.customer.city, o.van, o.at, o.updated])),
    insert('order_items', 'order_id, product_id, product_name, unit_price, quantity, line_total',
      orders.flatMap((o) => o.items.map(([p, quantity]) => [o.id, p.id, p.name, p.price, quantity, cents(p.price * quantity)]))),
    insert('payments', 'order_id, intent_id, amount, currency, status, gateway_ref, attempts, created_at, updated_at', payments),
    insert('refund_requests', 'order_id, requested_by, reason, status, reviewed_by, reviewed_at, review_note, created_at', refunds.sort(byTime(7))),
    insert('inventory_reservations', 'product_id, order_id, quantity, status, expires_at, created_at', unpaid.items.map(([p, quantity]) => [p.id, unpaid.id, quantity, 'RESERVED', minutesAgo(-1440), unpaid.at])),
    insert('order_notes', 'order_id, author_id, note, created_at', notes),
    insert('order_audit_logs', 'order_id, actor_id, action, from_status, to_status, details, created_at', trail.sort(byTime(6))),
    insert('reviews', 'product_id, user_id, rating, comment, created_at, updated_at', reviews),
    insert('user_action_logs', 'user_id, action, details, created_at', actions.sort(byTime(3))),
    insert('notifications', 'user_id, recipient_email, type, subject, body, status, created_at', notices.sort(byTime(6))),
    'COMMIT;\n',
  ].join('')
}

/** Writes the product pictures into the uploads folder the demo uses. */
function writePictures(uploads) {
  const folder = path.join(uploads, 'products')
  fs.mkdirSync(folder, { recursive: true })
  for (const p of PRODUCTS) fs.writeFileSync(path.join(folder, `${p.sku}.svg`), picture(...p.art))
}

module.exports = { demoSql, writePictures }
