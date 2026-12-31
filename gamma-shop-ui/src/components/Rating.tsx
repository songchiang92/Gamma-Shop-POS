export function Rating({ average, count }: { average: number | null; count: number }) {
  if (average === null) return <span className="text-body-secondary small">No reviews yet</span>
  return (
    <span className="small">
      <span aria-hidden="true">★</span> {average.toFixed(1)} of 5 ({count} {count === 1 ? 'review' : 'reviews'})
    </span>
  )
}
