import { useState } from 'react'
import { CAlert, CButton, CCard, CCardBody, CCardHeader, CSpinner } from '@coreui/react-pro'
import { api } from '../../api/client'

interface ReconcileResult {
  consistent: boolean
  paidOrdersWithoutSuccessfulPayment: string[]
  successfulPaymentsWithUnpaidOrders: string[]
}

function Mismatches({ id, title, orders }: { id: string; title: string; orders: string[] }) {
  if (orders.length === 0) return null
  return (
    <div data-testid={`payments-${id}`}>
      <h6>
        {title} ({orders.length})
      </h6>
      <ul className="m-0">
        {orders.map((order) => (
          <li key={order}>{order}</li>
        ))}
      </ul>
    </div>
  )
}

export function PaymentsPage() {
  const [result, setResult] = useState<ReconcileResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function reconcile() {
    setLoading(true)
    setError(null)
    try {
      setResult(await api.get<ReconcileResult>('/api/admin/payments/reconcile'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check the payments')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="d-flex flex-column gap-3">
      <h2 className="m-0">Payments</h2>

      {error && (
        <CAlert data-testid="payments-error" color="danger" dismissible onClose={() => setError(null)}>
          {error}
        </CAlert>
      )}

      <CCard>
        <CCardHeader>Check payments against orders</CCardHeader>
        <CCardBody className="d-flex flex-column gap-3">
          <p className="text-body-secondary m-0">
            Finds orders marked as paid without a payment, and payments whose order is still unpaid.
          </p>
          <div>
            <CButton data-testid="payments-reconcile" color="primary" onClick={reconcile} disabled={loading}>
              {loading ? <CSpinner size="sm" /> : 'Run reconciliation'}
            </CButton>
          </div>
          {result && (
            <div data-testid="payments-reconcile-result" className="d-flex flex-column gap-3">
              <CAlert color={result.consistent ? 'success' : 'warning'} className="m-0">
                {result.consistent
                  ? 'All payments match their orders.'
                  : 'Some payments and orders do not match. Check the orders below.'}
              </CAlert>
              <Mismatches
                id="orders-without-payment"
                title="Marked as paid, but no successful payment"
                orders={result.paidOrdersWithoutSuccessfulPayment}
              />
              <Mismatches
                id="payments-without-paid-order"
                title="Payment received, but the order is not paid"
                orders={result.successfulPaymentsWithUnpaidOrders}
              />
            </div>
          )}
        </CCardBody>
      </CCard>
    </div>
  )
}
