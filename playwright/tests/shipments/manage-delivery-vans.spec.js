const { test, expect } = require('../../utils/fixtures')
const { ShipmentsPage } = require('../../pages/ShipmentsPage')
const { staffSession, paidOrder, setOrderStatus, vanLoadedWithOrder, getOrder, uid } = require('../../utils/apiClient')

test.describe('Delivery vans', () => {
  let shipments
  test.beforeEach(async ({ page, shot, openAs }) => {
    shipments = new ShipmentsPage(page, shot)
    await openAs(await staffSession())
  })
  const open = () => shipments.navTo('shipments', 'Shipments')

  test('TC-SHIPMENTS-01 create a van', async ({ change }) => {
    await open()
    const label = `Van ${uid()}`
    const id = await change('create van', () => shipments.createVan(label, 3))
    await expect(shipments.vanCard(id)).toContainText('0 / 3')
  })

  test('TC-SHIPMENTS-02 load an order onto a van', async ({ change }) => {
    const { order } = await paidOrder()
    await setOrderStatus((await staffSession()).token, order.id, 'PROCESSING')
    await open()
    const van = await shipments.createVan(`Van ${uid()}`, 3)
    await shipments.selectUnassignedOrder(order.id)
    await change('load order', () => shipments.addSelectedToVan(van))
    await expect(shipments.vanCard(van)).toContainText(order.orderNumber)
    await expect(shipments.vanCard(van)).toContainText('1 / 3')
  })

  test('TC-SHIPMENTS-03 select every order for one city', async ({ change }) => {
    const city = `City ${uid()}`
    const { token } = await staffSession()
    const ids = []
    for (let i = 0; i < 2; i++) {
      const { order } = await paidOrder({ shippingCity: city })
      await setOrderStatus(token, order.id, 'PROCESSING')
      ids.push(order.id)
    }
    await open()
    await change('select city', () => shipments.selectCity(city))
    for (const id of ids) await expect(shipments.unassignedCheckbox(id)).toBeChecked()
  })

  test('TC-SHIPMENTS-04 change the capacity', async ({ change }) => {
    const { van } = await vanLoadedWithOrder()
    await open()
    await change('capacity', () => shipments.setCapacity(van.id, 8))
  })

  test('TC-SHIPMENTS-05 take an order off a van', async ({ change }) => {
    const { van, order } = await vanLoadedWithOrder()
    await open()
    await change('remove order', () => shipments.removeOrder(order.id))
    await expect(shipments.vanCard(van.id)).toContainText('0 / 5')
  })

  test('TC-SHIPMENTS-06 dispatch a van', async () => {
    const { van, order, customer } = await vanLoadedWithOrder()
    await open()
    await shipments.dispatchVan(van.id)
    await expect(shipments.vanCard(van.id)).toHaveCount(0)
    await shipments.openHistory()
    await expect(shipments.historyEntry(van.id)).toContainText(order.orderNumber)
    expect((await getOrder(customer.token, order.id)).status).toBe('SHIPPED')
  })

  test('TC-SHIPMENTS-07 cancel a van and return its orders', async ({ change }) => {
    const { van, order } = await vanLoadedWithOrder()
    await open()
    await change('cancel van', () => shipments.cancelVan(van.id))
    await expect(shipments.unassignedRow(order.id)).toBeVisible()
  })
})
