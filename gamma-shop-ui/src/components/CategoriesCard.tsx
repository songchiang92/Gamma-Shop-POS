import { useState } from 'react'
import { CAlert, CButton, CCard, CCardBody, CCardHeader, CForm, CFormInput } from '@coreui/react-pro'
import { api } from '../api/client'
import type { CategoryResponse } from '../api/types'

/** Add, rename and delete product categories. */
export function CategoriesCard({ categories, onChanged }: { categories: CategoryResponse[]; onChanged: () => void }) {
  const [newName, setNewName] = useState('')
  const [names, setNames] = useState<Record<number, string>>({})
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<unknown>) {
    setError(null)
    try {
      await action()
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the category')
    }
  }

  return (
    <CCard>
      <CCardHeader>Categories</CCardHeader>
      <CCardBody className="d-flex flex-column gap-2">
        {error && (
          <CAlert data-testid="categories-error" color="danger" dismissible onClose={() => setError(null)}>
            {error}
          </CAlert>
        )}
        <CForm
          className="d-flex gap-2 align-items-end"
          onSubmit={(e) => {
            e.preventDefault()
            run(async () => {
              await api.post('/api/admin/categories', { name: newName })
              setNewName('')
            })
          }}
        >
          <CFormInput
            data-testid="category-new-name"
            label="New category"
            required
            maxLength={100}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            style={{ width: 240 }}
          />
          <CButton data-testid="category-add" type="submit" color="primary">
            Add
          </CButton>
        </CForm>
        {categories.map((category) => {
          const name = names[category.id] ?? category.name
          return (
            <div key={category.id} data-testid={`category-row-${category.id}`} className="d-flex gap-2">
              <CFormInput
                data-testid={`category-name-${category.id}`}
                aria-label={`Name of category ${category.name}`}
                size="sm"
                maxLength={100}
                value={name}
                onChange={(e) => setNames({ ...names, [category.id]: e.target.value })}
                style={{ width: 240 }}
              />
              <CButton
                data-testid={`category-rename-${category.id}`}
                size="sm"
                color="secondary"
                disabled={!name.trim() || name === category.name}
                onClick={() => run(() => api.put(`/api/admin/categories/${category.id}`, { name }))}
              >
                Rename
              </CButton>
              <CButton
                data-testid={`category-delete-${category.id}`}
                size="sm"
                color="danger"
                variant="outline"
                onClick={() => {
                  if (confirm(`Delete the category ${category.name}? Its products are kept, without a category.`)) {
                    run(() => api.del(`/api/admin/categories/${category.id}`))
                  }
                }}
              >
                Delete
              </CButton>
            </div>
          )
        })}
      </CCardBody>
    </CCard>
  )
}
