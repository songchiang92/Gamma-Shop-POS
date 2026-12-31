import { useEffect, useState } from 'react'
import { CAlert, CButton, CForm, CFormSelect, CFormTextarea } from '@coreui/react-pro'
import { api } from '../api/client'
import type { MyReviewResponse, PageResponse, ReviewResponse } from '../api/types'
import { useAuth } from '../state/AuthContext'

/** Reviews of one product, with a form for customers who have received it. */
export function ProductReviews({ productId, onChanged }: { productId: number; onChanged: () => void }) {
  const { user } = useAuth()
  const [reviews, setReviews] = useState<PageResponse<ReviewResponse> | null>(null)
  const [mine, setMine] = useState<MyReviewResponse | null>(null)
  const [rating, setRating] = useState('5')
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function loadPage(page: number) {
    const next = await api.get<PageResponse<ReviewResponse>>(`/api/products/${productId}/reviews?page=${page}&size=10`)
    setReviews((shown) => (page > 0 && shown ? { ...next, content: [...shown.content, ...next.content] } : next))
  }

  async function load() {
    await loadPage(0)
    if (!user) return
    const result = await api.get<MyReviewResponse>(`/api/reviews/products/${productId}`)
    setMine(result)
    setRating(String(result.review?.rating ?? 5))
    setComment(result.review?.comment ?? '')
  }

  /** Runs an action, showing its error message if it fails. */
  async function run(action: () => Promise<void>) {
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong with the reviews')
    }
  }

  useEffect(() => {
    run(load)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, user?.id])

  const save = () =>
    run(async () => {
      await api.put(`/api/reviews/products/${productId}`, { rating: Number(rating), comment })
      await load()
      onChanged()
    })

  const remove = (id: number) =>
    run(async () => {
      if (!confirm('Delete this review?')) return
      await api.del(`/api/reviews/${id}`)
      await load()
      onChanged()
    })

  return (
    <section data-testid="product-reviews" className="d-flex flex-column gap-3">
      <h5 className="m-0">Reviews</h5>
      {error && (
        <CAlert data-testid="reviews-error" color="danger" className="m-0">
          {error}
        </CAlert>
      )}

      {mine?.canReview && (
        <CForm
          className="d-flex flex-column gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <CFormSelect
            data-testid="review-rating"
            label="Your rating"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            style={{ width: 160 }}
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} of 5
              </option>
            ))}
          </CFormSelect>
          <CFormTextarea
            data-testid="review-comment"
            label="Comment (optional)"
            rows={2}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <CButton data-testid="review-submit" type="submit" size="sm" color="primary" className="align-self-start">
            {mine.review ? 'Update my review' : 'Post review'}
          </CButton>
        </CForm>
      )}
      {!mine?.canReview && (
        <p className="text-body-secondary small m-0">You can write a review after your order for this product is completed.</p>
      )}

      {reviews?.content.length === 0 && <p className="text-body-secondary m-0">No reviews yet.</p>}
      {reviews?.content.map((review) => (
        <div key={review.id} data-testid={`review-${review.id}`} className="border-top pt-2">
          <div className="d-flex gap-2 align-items-center">
            <strong>{review.rating} of 5</strong>
            <span className="text-body-secondary small">
              {review.authorName}, {new Date(review.createdAt).toLocaleDateString()}
            </span>
            {(user?.role === 'ADMIN' || review.id === mine?.review?.id) && (
              <CButton
                data-testid={`review-delete-${review.id}`}
                size="sm"
                color="danger"
                variant="ghost"
                onClick={() => remove(review.id)}
              >
                Delete
              </CButton>
            )}
          </div>
          {review.comment && <p className="m-0">{review.comment}</p>}
        </div>
      ))}
      {reviews && reviews.page + 1 < reviews.totalPages && (
        <CButton
          data-testid="reviews-more"
          size="sm"
          color="secondary"
          variant="outline"
          className="align-self-start"
          onClick={() => run(() => loadPage(reviews.page + 1))}
        >
          Show more reviews
        </CButton>
      )}
    </section>
  )
}
