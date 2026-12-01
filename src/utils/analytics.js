export function parseDate(str) {
    const [month, day, year] = str.split('/').map(Number)
    return new Date(year, month - 1, day)
  }
  
  export function toKey(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${date.getFullYear()}-${month}-${day}`
  }
  
  export function formatKey(key, locale) {
    const [year, month, day] = key.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }
  
  export function dayNumber(key) {
    const [year, month, day] = key.split('-').map(Number)
    return Math.round(Date.UTC(year, month - 1, day) / 86400000)
  }
  
  export function toKeys(entries) {
    return entries
      .filter((entry) => typeof entry.date === 'string')
      .map((entry) => toKey(parseDate(entry.date)))
  }
  
  export function dailyAverages(entries, field) {
    const sums = {}
    entries.forEach((entry) => {
      if (typeof entry.date !== 'string' || !Number.isFinite(entry[field])) return
      const key = toKey(parseDate(entry.date))
      sums[key] = sums[key] || { total: 0, count: 0 }
      sums[key].total += entry[field]
      sums[key].count += 1
    })
  
    const averages = {}
    Object.entries(sums).forEach(([key, { total, count }]) => {
      averages[key] = total / count
    })
    return averages
  }