const { test, expect } = require('../../utils/fixtures')
const { OrderQueuePage } = require('../../pages/OrderQueuePage')
const { staffSession, paidOrder, orderInStatus } = require('../../utils/apiClient')

test.describe('Find orders in the queue', () => {
  let queue
  test.beforeEach(async ({ page, shot, openAs }) => {
    queue = new OrderQueuePage(page, shot)
    await openAs(await staffSession())
    await queue.navTo('queue', 'Order queue')
  })

  test('TC-QUEUE-01 filter by status', async ({ change }) => {
    const { order } = await orderInStatus('PROCESSING')
    const row = queue.row(order.id)
    await change('status filter', async () => {
      await queue.filterByStatus('PROCESSING')
      await expect(row).toBeVisible()
    })
    await queue.filterByStatus('COMPLETED')
    await expect(row).toHaveCount(0)
  })

  test('TC-QUEUE-02 show only orders waiting to be handled', async ({ change }) => {
    const { order: waiting } = await paidOrder()
    const { order: started } = await orderInStatus('PROCESSING')
    await change('pending only', async () => {
      await queue.showPendingOnly()
      await expect(queue.row(waiting.id)).toBeVisible()
      await expect(queue.row(started.id)).toHaveCount(0)
    })
  })

  test('TC-QUEUE-03 refresh picks up new orders', async ({ change }) => {
    await queue.filterByStatus('PAID')
    const { order } = await paidOrder()
    const row = queue.row(order.id)
    await expect(row).toHaveCount(0)
    await change('refresh', async () => {
      await queue.refresh()
      await expect(row).toBeVisible()
    })
  })

  test('TC-QUEUE-11 the newest orders are listed first', async () => {
    const { order: older } = await paidOrder()
    const { order: newer } = await paidOrder()
    await queue.refresh()
    await expect(queue.row(newer.id)).toBeVisible()
    const ids = await queue.listedIds()
    expect(ids.indexOf(String(newer.id))).toBeLessThan(ids.indexOf(String(older.id)))
  })
})
