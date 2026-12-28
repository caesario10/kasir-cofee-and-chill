export const CATEGORY_LABELS = {
  coffee: 'Coffee',
  dessert: 'Dessert',
  other: 'Lainnya',
}

export function formatRupiah(amount) {
  const value = Number.isFinite(amount) ? Math.trunc(amount) : 0
  return `Rp ${value.toLocaleString('id-ID')}`
}

export function getCategoryLabel(category) {
  return CATEGORY_LABELS[category] ?? 'Lainnya'
}

export function getWibDateKey(dateInput = new Date()) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput)
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function formatWibDateTime(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput)
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
  return `${formatted} WIB`
}

export function formatCoffeeOption(temperature, sugarLevel) {
  if (!temperature && !sugarLevel) return ''
  const tempLabel = temperature === 'hot' ? 'Hot' : 'Cold'
  const sugarMap = {
    normal: 'Normal Sugar',
    less: 'Less Sugar',
    no: 'No Sugar',
  }
  return `${tempLabel} · ${sugarMap[sugarLevel] ?? 'Normal Sugar'}`
}

export function getPaymentMethodLabel(method) {
  if (method === 'qris') return 'QRIS'
  if (method === 'transfer') return 'Transfer'
  return 'Tunai'
}

export function getOrderTypeLabel(orderType) {
  return orderType === 'dine_in' ? 'Dine-in' : 'Takeaway'
}
