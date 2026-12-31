import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CFormSelect,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react-pro'
import { api, money } from '../../api/client'
import type { ProductResponse } from '../../api/types'
import { SalesLineChart, type DaySales } from '../../components/SalesLineChart'
import { localDay } from '../../dates'
import type { Route } from '../../routes'

interface TopProduct {
  productId: number
  productName: string
  unitsSold: number
  sales: number
}

interface DashboardData {
  revenue: { orderCount: number; net: number }
  days: DaySales[]
  top: TopProduct[]
  lowStock: ProductResponse[]
}

async function fetchDashboard(period: number): Promise<DashboardData> {
  const range = `start=${localDay(period - 1)}&end=${localDay()}`
  const [revenue, daily, top, lowStock] = await Promise.all([
    api.get<DashboardData['revenue']>(`/api/admin/reports/revenue?${range}`),
    api.get<DaySales[]>(`/api/admin/reports/sales/daily?${range}`),
    api.get<TopProduct[]>(`/api/admin/reports/top-products?${range}&limit=5`),
    api.get<ProductResponse[]>('/api/admin/products/low-stock'),
  ])
  // the report leaves out days without sales; the chart needs them as 0
  const byDay = new Map(daily.map((d) => [d.day, d]))
  const days = Array.from({ length: period }, (_, i) => {
    const day = localDay(period - 1 - i)
    return byDay.get(day) ?? { day, orderCount: 0, revenue: 0 }
  })
  return { revenue, days, top, lowStock }
}

function Tile({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <CCol>
      <CCard className="h-100">
        <CCardBody>
          <div className="text-body-secondary small">{label}</div>
          <div data-testid={`dashboard-${id}`} className="fs-4 fw-semibold">
            {children}
          </div>
        </CCardBody>
      </CCard>
    </CCol>
  )
}

export function DashboardPage({ onNavigate }: { onNavigate: (route: Route) => void }) {
  const [period, setPeriod] = useState(30)
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let current = true // ignore a slow answer for a period that is no longer selected
    fetchDashboard(period).then(
      (result) => {
        if (!current) return
        setData(result)
        setError(null)
      },
      (err) => current && setError(err instanceof Error ? err.message : 'Could not load the dashboard'),
    )
    return () => {
      current = false
    }
  }, [period])

  const mostUnits = data?.top.length ? Math.max(...data.top.map((p) => p.unitsSold)) : 1

  return (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex justify-content-between align-items-end flex-wrap gap-2">
        <h2 className="m-0">Dashboard</h2>
        <CFormSelect
          data-testid="dashboard-period"
          aria-label="Period"
          value={period}
          onChange={(e) => setPeriod(Number(e.target.value))}
          style={{ width: 160 }}
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </CFormSelect>
      </div>

      {error && (
        <CAlert data-testid="dashboard-error" color="danger" className="m-0">
          {error}
        </CAlert>
      )}
      {!data && !error && <CSpinner />}

      {data && (
        <>
          <CRow xs={{ cols: 2 }} md={{ cols: 4 }} className="g-3">
            <Tile id="revenue" label="Revenue">
              {money(data.revenue.net)}
            </Tile>
            <Tile id="orders" label="Paid orders">
              {data.revenue.orderCount}
            </Tile>
            <Tile id="average" label="Average order">
              {data.revenue.orderCount ? money(data.revenue.net / data.revenue.orderCount) : '-'}
            </Tile>
            <Tile id="low-stock-count" label="Products low on stock now">
              {data.lowStock.length}
            </Tile>
          </CRow>

          <CCard>
            <CCardHeader>Revenue per day (MYR)</CCardHeader>
            <CCardBody className="d-flex flex-column gap-2">
              <SalesLineChart days={data.days} />
              <details>
                <summary data-testid="dashboard-show-table">Show as a table</summary>
                <CTable data-testid="dashboard-sales-table" small responsive>
                  <CTableHead>
                    <CTableRow>
                      <CTableHeaderCell>Day</CTableHeaderCell>
                      <CTableHeaderCell className="text-end">Orders</CTableHeaderCell>
                      <CTableHeaderCell className="text-end">Revenue</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {data.days.toReversed().map((d) => (
                      <CTableRow key={d.day}>
                        <CTableDataCell>{d.day}</CTableDataCell>
                        <CTableDataCell className="text-end">{d.orderCount}</CTableDataCell>
                        <CTableDataCell className="text-end">{money(d.revenue)}</CTableDataCell>
                      </CTableRow>
                    ))}
                  </CTableBody>
                </CTable>
              </details>
            </CCardBody>
          </CCard>

          <CRow xs={{ cols: 1 }} md={{ cols: 2 }} className="g-3">
            <CCol>
              <CCard className="h-100">
                <CCardHeader>Top products by units sold</CCardHeader>
                <CCardBody data-testid="dashboard-top-products" className="d-flex flex-column gap-3">
                  {data.top.length === 0 && <p className="text-body-secondary m-0">No sales in this period.</p>}
                  {data.top.map((p) => (
                    <div key={p.productId} data-testid={`dashboard-top-product-${p.productId}`}>
                      <div className="d-flex justify-content-between gap-2 small">
                        <span>{p.productName}</span>
                        <span className="text-nowrap">
                          {p.unitsSold} sold, {money(p.sales)}
                        </span>
                      </div>
                      <div
                        style={{
                          width: `${(p.unitsSold / mostUnits) * 100}%`,
                          height: 12,
                          borderRadius: '0 4px 4px 0',
                          background: 'var(--chart-series)',
                        }}
                      />
                    </div>
                  ))}
                </CCardBody>
              </CCard>
            </CCol>
            <CCol>
              <CCard className="h-100">
                <CCardHeader className="d-flex justify-content-between align-items-center">
                  Low on stock now
                  <CButton
                    data-testid="dashboard-manage-products"
                    size="sm"
                    color="secondary"
                    onClick={() => onNavigate('products')}
                  >
                    Manage products
                  </CButton>
                </CCardHeader>
                <CCardBody data-testid="dashboard-low-stock">
                  {data.lowStock.length === 0 ? (
                    <p className="text-body-secondary m-0">Nothing is low on stock.</p>
                  ) : (
                    <CTable small responsive className="m-0">
                      <CTableHead>
                        <CTableRow>
                          <CTableHeaderCell>Product</CTableHeaderCell>
                          <CTableHeaderCell className="text-end">Left</CTableHeaderCell>
                          <CTableHeaderCell className="text-end">Alert level</CTableHeaderCell>
                        </CTableRow>
                      </CTableHead>
                      <CTableBody>
                        {data.lowStock.map((p) => (
                          <CTableRow key={p.id} data-testid={`dashboard-low-stock-${p.id}`}>
                            <CTableDataCell>{p.name}</CTableDataCell>
                            <CTableDataCell className="text-end">{p.slotQuantity}</CTableDataCell>
                            <CTableDataCell className="text-end">{p.lowStockThreshold}</CTableDataCell>
                          </CTableRow>
                        ))}
                      </CTableBody>
                    </CTable>
                  )}
                </CCardBody>
              </CCard>
            </CCol>
          </CRow>
        </>
      )}
    </div>
  )
}
