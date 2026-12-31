import { useState } from 'react'
import { CBadge, CButton, CModal, CModalBody, CModalHeader, CModalTitle, CSpinner } from '@coreui/react-pro'
import { money } from '../api/client'
import type { OrderResponse, PaymentIntentResponse } from '../api/types'

/** Stands in for the payment provider's page. No card details are asked for and no money moves. */
export function PaymentDialog({
  order,
  intent,
  onPay,
  onClose,
}: {
  order: OrderResponse
  intent: PaymentIntentResponse
  onPay: (outcome: 'success' | 'fail') => Promise<void>
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)

  async function pay(outcome: 'success' | 'fail') {
    setBusy(true)
    try {
      await onPay(outcome)
    } finally {
      setBusy(false)
    }
  }

  return (
    <CModal visible alignment="center" backdrop="static" data-testid={`payment-dialog-${order.id}`} onClose={onClose}>
      <CModalHeader>
        <CModalTitle className="d-flex align-items-center gap-2">
          Checkout <CBadge color="warning">Test mode</CBadge>
        </CModalTitle>
      </CModalHeader>
      <CModalBody className="d-flex flex-column gap-3">
        <div>
          <div className="text-body-secondary">Order {order.orderNumber}</div>
          <div className="fs-2 fw-semibold">{money(intent.amount, intent.currency)}</div>
        </div>
        <ul className="list-unstyled m-0 border-top border-bottom py-2">
          {order.items.map((item) => (
            <li key={item.productId} className="d-flex justify-content-between gap-3 py-1">
              <span>
                {item.quantity} x {item.productName}
              </span>
              <span className="text-nowrap">{money(item.lineTotal)}</span>
            </li>
          ))}
          {Number(order.discountTotal) > 0 && (
            <li className="d-flex justify-content-between gap-3 py-1">
              <span>Discount</span>
              <span className="text-nowrap">- {money(order.discountTotal)}</span>
            </li>
          )}
        </ul>
        <div className="d-flex justify-content-between border rounded p-3">
          <span>Test card</span>
          <span className="text-body-secondary">ending in 4242</span>
        </div>
        <CButton data-testid={`order-pay-success-${order.id}`} color="primary" size="lg" disabled={busy} onClick={() => pay('success')}>
          {busy ? <CSpinner size="sm" /> : `Pay ${money(intent.amount, intent.currency)}`}
        </CButton>
        <CButton data-testid={`order-pay-fail-${order.id}`} color="secondary" variant="ghost" disabled={busy} onClick={() => pay('fail')}>
          Try a declined card
        </CButton>
        <p className="small text-body-secondary text-center m-0">No real money is charged.</p>
      </CModalBody>
    </CModal>
  )
}
