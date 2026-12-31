/** A day as YYYY-MM-DD in the user's own time zone (toISOString would give the UTC day). */
export function localDay(daysAgo = 0) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
