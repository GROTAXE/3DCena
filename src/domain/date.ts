// Treat estimates as calendar days, independent of the browser's time zone.
export function parseDate(input: string): Date | null {
  const local = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(input)
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input)
  const compact = /^(\d{2})(\d{2})(\d{4})$/.exec(input)
  const parts = local ?? compact ?? iso
  if (!parts) return null
  const [,a,m,b] = parts.map(Number)
  const [year,day] = iso ? [a,b] : [b,a]
  if (year < 1000) return null
  const date = new Date(year, m-1, day, 12)
  return date.getFullYear() === year && date.getMonth() === m-1 && date.getDate() === day ? date : null
}

export function displayDate(date: Date, language = 'en') {
  const parts = [date.getDate(), date.getMonth()+1, date.getFullYear()]
    .map(n => String(n).padStart(2,'0'))
  if (language === 'ja') return parts.reverse().join('-')
  return parts.join(language === 'es' ? '/' : '.')
}
