const fs = require('fs')
const { test, expect } = require('../../utils/fixtures')
const { OrderQueuePage } = require('../../pages/OrderQueuePage')
const { staffSession, pendingOrder, paidOrder, orderInStatus } = require('../../utils/apiClient')

test.describe('Handle an order', () => {
  let queue
  const openOrder = async (order) => {
    await queue.navTo('queue', 'Order queue')
    await queue.open(order)
  }
  test.beforeEach(async ({ page, shot, openAs }) => {
    queue = new OrderQueuePage(page, shot)
    await openAs(await staffSession())
  })

  test('TC-QUEUE-04 assign a staff member', async ({ change }) => {
    const { order } = await paidOrder()
    await openOrder(order)
    await expect(queue.detail(order.id)).toContainText('unassigned')
    await change('assign', async () => {
      expect(await queue.assignFirstStaff()).toBe(true)
      await expect(queue.detail(order.id)).not.toContainText('unassigned')
    })
  })

  test('TC-QUEUE-05 move an order from paid to completed', async ({ change }) => {
    const { order } = await paidOrder()
    await openOrder(order)
    const steps = [
      ['PROCESSING', () => queue.setStatus('PROCESSING')],
      ['PACKED', () => queue.markPacked()],
      ['SHIPPED', () => queue.markShipped()],
      ['COMPLETED', () => queue.markCompleted()],
    ]
    for (const [status, action] of steps) {
      await change(status, async () => {
        await action()
        await expect(queue.title(order.id)).toContainText(status)
      })
    }
  })

  test('TC-QUEUE-06 a finished order cannot go back to processing', async () => {
    const { order } = await orderInStatus('COMPLETED')
    await openOrder(order)
    await queue.trySetStatus('PROCESSING')
    await expect(queue.error).toBeVisible()
    await expect(queue.title(order.id)).toContainText('COMPLETED')
  })

  test('TC-QUEUE-07 cancel an unpaid order', async ({ change }) => {
    const { order } = await pendingOrder()
    await openOrder(order)
    await change('cancel', async () => {
      await queue.cancelOrder()
      await expect(queue.detail(order.id)).toContainText('CANCELLED')
    })
  })

  test('TC-QUEUE-08 correct the delivery address', async ({ page, change }) => {
    const { order } = await paidOrder()
    await openOrder(order)
    await change('address', () => queue.fixAddress('99 Corrected Road', 'Penang'))
    await page.reload()
    await openOrder(order)
    await expect(queue.address).toHaveValue('99 Corrected Road')
    await expect(queue.city).toHaveValue('Penang')
  })

  test('TC-QUEUE-09 add a note', async ({ change }) => {
    const { order } = await paidOrder()
    await openOrder(order)
    await change('note', () => queue.addNote('Leave at the front desk'))
    await expect(queue.detail(order.id)).toContainText('Leave at the front desk')
  })

  test('TC-QUEUE-10 download the invoice', async () => {
    const { order } = await paidOrder()
    await openOrder(order)
    const download = await queue.downloadInvoice()
    expect(download.suggestedFilename()).toBe(`invoice-${order.id}.pdf`)
    expect(fs.readFileSync(await download.path()).subarray(0, 5).toString()).toBe('%PDF-')
  })
})
