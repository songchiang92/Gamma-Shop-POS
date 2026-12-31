import { useEffect, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CFormInput,
  CFormSelect,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react-pro'
import { api } from '../../api/client'
import type { OrderAuditEntry, PageResponse, UserActionEntry } from '../../api/types'

const roleColor: Record<string, string> = { ADMIN: 'danger', STAFF: 'warning', CUSTOMER: 'info' }

export function AuditPage() {
  const [orderId, setOrderId] = useState('')
  const [orderAudit, setOrderAudit] = useState<OrderAuditEntry[] | null>(null)
  const [loadingOrder, setLoadingOrder] = useState(false)

  const [userId, setUserId] = useState('')
  const [role, setRole] = useState('')
  const [actions, setActions] = useState<PageResponse<UserActionEntry> | null>(null)
  const [loadingActions, setLoadingActions] = useState(false)

  const [error, setError] = useState<string | null>(null)

  async function lookupOrder() {
    if (!orderId) return
    setLoadingOrder(true)
    setError(null)
    try {
      const data = await api.get<OrderAuditEntry[]>(`/api/admin/audit/orders/${orderId}`)
      setOrderAudit(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load order audit trail')
    } finally {
      setLoadingOrder(false)
    }
  }

  async function loadUserActions(page = 0) {
    setLoadingActions(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(page), size: '50' })
      if (userId) params.set('userId', userId)
      if (role) params.set('role', role)
      const data = await api.get<PageResponse<UserActionEntry>>(`/api/admin/audit/user-actions?${params.toString()}`)
      setActions(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load user actions')
    } finally {
      setLoadingActions(false)
    }
  }

  useEffect(() => {
    loadUserActions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="d-flex flex-column gap-3">
      <h2 className="m-0">Audit log</h2>

      {error && (
        <CAlert data-testid="audit-error" color="danger" dismissible onClose={() => setError(null)}>
          {error}
        </CAlert>
      )}

      <CCard>
        <CCardHeader>Order history</CCardHeader>
        <CCardBody className="d-flex flex-column gap-3">
          <div className="d-flex gap-2 align-items-end">
            <CFormInput
              data-testid="audit-order-id"
              label="Order ID"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              style={{ width: 160 }}
            />
            <CButton data-testid="audit-lookup-order" color="primary" onClick={lookupOrder} disabled={!orderId}>
              Look up
            </CButton>
          </div>
          {loadingOrder ? (
            <CSpinner size="sm" />
          ) : orderAudit ? (
            orderAudit.length === 0 ? (
              <p className="text-body-secondary m-0">No audit entries for that order.</p>
            ) : (
              <CTable responsive small>
                <CTableHead>
                  <CTableRow>
                    <CTableHeaderCell>When</CTableHeaderCell>
                    <CTableHeaderCell>Actor</CTableHeaderCell>
                    <CTableHeaderCell>Action</CTableHeaderCell>
                    <CTableHeaderCell>From &rarr; To</CTableHeaderCell>
                    <CTableHeaderCell>Details</CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {orderAudit.map((entry) => (
                    <CTableRow data-testid={`audit-order-entry-${entry.id}`} key={entry.id}>
                      <CTableDataCell>{new Date(entry.createdAt).toLocaleString()}</CTableDataCell>
                      <CTableDataCell>{entry.actorId ?? 'system'}</CTableDataCell>
                      <CTableDataCell>{entry.action}</CTableDataCell>
                      <CTableDataCell>
                        {entry.fromStatus ?? '-'} &rarr; {entry.toStatus ?? '-'}
                      </CTableDataCell>
                      <CTableDataCell>{entry.details ?? '-'}</CTableDataCell>
                    </CTableRow>
                  ))}
                </CTableBody>
              </CTable>
            )
          ) : null}
        </CCardBody>
      </CCard>

      <CCard>
        <CCardHeader>User actions</CCardHeader>
        <CCardBody className="d-flex flex-column gap-3">
          <div className="d-flex gap-2 align-items-end">
            <CFormInput
              data-testid="audit-user-id"
              label="User ID (optional)"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              style={{ width: 160 }}
            />
            <CFormSelect
              data-testid="audit-role-filter"
              label="Done by"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              style={{ width: 160 }}
            >
              <option value="">Everyone</option>
              <option value="CUSTOMER">Customers</option>
              <option value="STAFF">Staff</option>
              <option value="ADMIN">Admins</option>
            </CFormSelect>
            <CButton data-testid="audit-load-user-actions" color="primary" onClick={() => loadUserActions()}>
              Load
            </CButton>
          </div>
          {loadingActions ? (
            <CSpinner size="sm" />
          ) : !actions || actions.content.length === 0 ? (
            <p className="text-body-secondary m-0">No actions found.</p>
          ) : (
            <>
            <CTable responsive small>
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>When</CTableHeaderCell>
                  <CTableHeaderCell>User</CTableHeaderCell>
                  <CTableHeaderCell>Action</CTableHeaderCell>
                  <CTableHeaderCell>Details</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {actions.content.map((entry) => (
                  <CTableRow data-testid={`audit-user-action-${entry.id}`} key={entry.id}>
                    <CTableDataCell>{new Date(entry.createdAt).toLocaleString()}</CTableDataCell>
                    <CTableDataCell>
                      {entry.userEmail && entry.userRole ? (
                        <>
                          {entry.userEmail} <span className="text-body-secondary">#{entry.userId}</span>{' '}
                          <CBadge color={roleColor[entry.userRole]}>{entry.userRole}</CBadge>
                        </>
                      ) : (
                        'Guest or deleted account'
                      )}
                    </CTableDataCell>
                    <CTableDataCell>{entry.action}</CTableDataCell>
                    <CTableDataCell>{entry.details ?? '-'}</CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
            <div className="d-flex gap-2 align-items-center">
              <CButton
                data-testid="audit-actions-newer"
                size="sm"
                color="secondary"
                disabled={actions.page === 0}
                onClick={() => loadUserActions(actions.page - 1)}
              >
                Newer
              </CButton>
              <span data-testid="audit-actions-page">
                Page {actions.page + 1} of {actions.totalPages} ({actions.totalElements} actions)
              </span>
              <CButton
                data-testid="audit-actions-older"
                size="sm"
                color="secondary"
                disabled={actions.page + 1 >= actions.totalPages}
                onClick={() => loadUserActions(actions.page + 1)}
              >
                Older
              </CButton>
            </div>
            </>
          )}
        </CCardBody>
      </CCard>
    </div>
  )
}
