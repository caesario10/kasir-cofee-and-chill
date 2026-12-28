import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { formatRupiah, getCategoryLabel, getWibDateKey } from '../lib/format.js'

const PERIOD_OPTIONS = [
  { key: 'day', label: 'Hari Ini' },
  { key: 'week', label: '7 Hari' },
  { key: 'month', label: 'Bulan Ini' },
]

function getLast7DaysKeys() {
  const days = []
  const now = new Date()
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 86400000)
    const key = getWibDateKey(d)
    const label = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
    }).format(d)
    days.push({ key, label })
  }
  return days
}

export default function DashboardPage() {
  const [transactions, setTransactions] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [period, setPeriod] = useState('day')
  const [physicalCashInput, setPhysicalCashInput] = useState('')
  const [shiftClosedNote, setShiftClosedNote] = useState('')

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setLoadError('')

    const [txRes, prodRes] = await Promise.all([
      supabase
        .from('transactions')
        .select(
          'id, total_amount, payment_method, created_at, transaction_items(product_name, quantity, subtotal)'
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('products')
        .select('id, name, category, stock, is_active')
        .eq('is_active', true)
        .order('stock', { ascending: true })
        .order('name', { ascending: true }),
    ])

    if (txRes.error || prodRes.error) {
      setLoadError(
        `Gagal memuat dashboard: ${txRes.error?.message || prodRes.error?.message}`
      )
    } else {
      setTransactions(txRes.data ?? [])
      setProducts(prodRes.data ?? [])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const todayKey = getWibDateKey(new Date())
  const monthPrefix = todayKey.slice(0, 7)
  const last7Days = useMemo(() => getLast7DaysKeys(), [])
  const last7Set = useMemo(
    () => new Set(last7Days.map((d) => d.key)),
    [last7Days]
  )

  const periodStats = useMemo(() => {
    const filtered = transactions.filter((tx) => {
      const key = getWibDateKey(tx.created_at)
      if (period === 'day') return key === todayKey
      if (period === 'week') return last7Set.has(key)
      return key.startsWith(monthPrefix)
    })

    const revenue = filtered.reduce(
      (sum, tx) => sum + (tx.total_amount ?? 0),
      0
    )

    return {
      list: filtered,
      count: filtered.length,
      revenue,
    }
  }, [transactions, period, todayKey, last7Set, monthPrefix])

  const trendData = useMemo(() => {
    const byDay = {}
    for (const d of last7Days) {
      byDay[d.key] = 0
    }
    for (const tx of transactions) {
      const key = getWibDateKey(tx.created_at)
      if (key in byDay) {
        byDay[key] += tx.total_amount ?? 0
      }
    }
    const maxVal = Math.max(1, ...Object.values(byDay))
    return last7Days.map((d) => ({
      ...d,
      revenue: byDay[d.key],
      pct: Math.round((byDay[d.key] / maxVal) * 100),
    }))
  }, [transactions, last7Days])

  const topMenus = useMemo(() => {
    const map = {}
    for (const tx of periodStats.list) {
      for (const item of tx.transaction_items ?? []) {
        const key = item.product_name
        if (!map[key]) {
          map[key] = { name: key, qty: 0, revenue: 0 }
        }
        map[key].qty += item.quantity ?? 0
        map[key].revenue += item.subtotal ?? 0
      }
    }
    return Object.values(map)
      .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
      .slice(0, 5)
  }, [periodStats.list])

  const lowStockProducts = useMemo(() => {
    return products.filter((p) => p.stock <= 5)
  }, [products])

  const systemCashToday = useMemo(() => {
    return transactions
      .filter(
        (tx) =>
          getWibDateKey(tx.created_at) === todayKey &&
          (tx.payment_method === 'cash' || !tx.payment_method)
      )
      .reduce((sum, tx) => sum + (tx.total_amount ?? 0), 0)
  }, [transactions, todayKey])

  const parsedPhysicalCash = useMemo(() => {
    const trimmed = physicalCashInput.trim()
    if (!/^\d+$/.test(trimmed)) return null
    const val = Number.parseInt(trimmed, 10)
    return Number.isSafeInteger(val) ? val : null
  }, [physicalCashInput])

  const cashDiff =
    parsedPhysicalCash !== null ? parsedPhysicalCash - systemCashToday : null

  function handleSaveShiftClose(event) {
    event.preventDefault()
    if (parsedPhysicalCash === null) return

    const diffText =
      cashDiff === 0
        ? 'Pas (Rp 0)'
        : cashDiff > 0
          ? `Lebih ${formatRupiah(cashDiff)}`
          : `Kurang ${formatRupiah(Math.abs(cashDiff))}`

    setShiftClosedNote(
      `Rekonsiliasi dicatat: Sistem ${formatRupiah(systemCashToday)}, Fisik ${formatRupiah(parsedPhysicalCash)}, Selisih ${diffText}.`
    )
  }

  return (
    <div className="dashboard-layout">
      <div className="panel-header">
        <div>
          <h1 className="catalog-title">Dashboard Admin</h1>
          <p className="panel-subtitle">
            Statistik penjualan (WIB), stok menipis, dan rekonsiliasi kas.
          </p>
        </div>
        <div className="dashboard-controls">
          <div className="filter-tabs" role="tablist" aria-label="Periode statistik">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={period === opt.key}
                className={
                  period === opt.key ? 'filter-tab active' : 'filter-tab'
                }
                onClick={() => setPeriod(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={loadDashboard}
            disabled={loading}
          >
            Muat Ulang
          </button>
        </div>
      </div>

      {loadError ? (
        <div className="error-box" role="alert">
          {loadError}
        </div>
      ) : null}

      <div className="summary-grid">
        <div className="summary-card">
          <span className="summary-label">
            Omzet ({PERIOD_OPTIONS.find((p) => p.key === period)?.label})
          </span>
          <strong className="summary-value">
            {loading ? 'Memuat…' : formatRupiah(periodStats.revenue)}
          </strong>
        </div>
        <div className="summary-card">
          <span className="summary-label">
            Jumlah Transaksi ({PERIOD_OPTIONS.find((p) => p.key === period)?.label})
          </span>
          <strong className="summary-value">
            {loading ? 'Memuat…' : periodStats.count}
          </strong>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="panel" aria-labelledby="trend-heading">
          <div className="panel-header">
            <div>
              <h2 id="trend-heading" className="panel-title">
                Tren Penjualan 7 Hari Terakhir (WIB)
              </h2>
              <p className="panel-subtitle">Total omzet harian dalam Rupiah.</p>
            </div>
          </div>

          {loading ? (
            <p className="state-message">Memuat…</p>
          ) : (
            <div className="trend-chart" role="img" aria-label="Grafik tren penjualan 7 hari terakhir">
              {trendData.map((day) => (
                <div key={day.key} className="trend-col">
                  <span className="trend-amount">
                    {day.revenue > 0
                      ? `${Math.round(day.revenue / 1000)}rb`
                      : '0'}
                  </span>
                  <div className="trend-bar-track">
                    <div
                      className="trend-bar-fill"
                      style={{
                        height: `${day.revenue > 0 ? Math.max(8, day.pct) : 0}%`,
                      }}
                      title={`${day.label}: ${formatRupiah(day.revenue)}`}
                    />
                  </div>
                  <span className="trend-label">{day.label}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel" aria-labelledby="top-menu-heading">
          <div className="panel-header">
            <div>
              <h2 id="top-menu-heading" className="panel-title">
                Top 5 Menu Terlaris
              </h2>
              <p className="panel-subtitle">
                Berdasarkan jumlah terjual pada periode terpilih.
              </p>
            </div>
          </div>

          {loading ? (
            <p className="state-message">Memuat…</p>
          ) : topMenus.length === 0 ? (
            <p className="state-message">Belum ada transaksi pada periode ini.</p>
          ) : (
            <ol className="top-menu-list">
              {topMenus.map((item, idx) => (
                <li key={item.name} className="top-menu-row">
                  <div className="top-menu-left">
                    <span className="rank-badge">{idx + 1}</span>
                    <span className="top-menu-name">{item.name}</span>
                  </div>
                  <div className="top-menu-right">
                    <strong>{item.qty} terjual</strong>
                    <span>{formatRupiah(item.revenue)}</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="dashboard-grid">
        <section className="panel" aria-labelledby="low-stock-heading">
          <div className="panel-header">
            <div>
              <h2 id="low-stock-heading" className="panel-title">
                Peringatan Stok Rendah (&le; 5)
              </h2>
              <p className="panel-subtitle">
                Menu aktif yang perlu segera ditambah stoknya.
              </p>
            </div>
          </div>

          {loading ? (
            <p className="state-message">Memuat…</p>
          ) : lowStockProducts.length === 0 ? (
            <p className="state-message">Semua stok produk aktif aman (&gt; 5).</p>
          ) : (
            <div className="low-stock-list">
              {lowStockProducts.map((product) => (
                <div key={product.id} className="low-stock-row">
                  <div>
                    <strong className="product-name">{product.name}</strong>
                    <div className="product-meta">
                      <span>{getCategoryLabel(product.category)}</span>
                    </div>
                  </div>
                  <span
                    className={
                      product.stock === 0
                        ? 'stock-alert-badge critical'
                        : 'stock-alert-badge warning'
                    }
                  >
                    {product.stock === 0
                      ? 'Stok Habis (0)'
                      : `Stok Menipis (${product.stock})`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel" aria-labelledby="shift-close-heading">
          <div className="panel-header">
            <div>
              <h2 id="shift-close-heading" className="panel-title">
                Rekonsiliasi Kas / Tutup Shift
              </h2>
              <p className="panel-subtitle">
                Bandingkan total tunai sistem hari ini ({todayKey}) dengan uang
                fisik di laci.
              </p>
            </div>
          </div>

          <form className="shift-form" onSubmit={handleSaveShiftClose} noValidate>
            <div className="shift-stat-row">
              <span>Total Tunai Sistem (Hari Ini)</span>
              <strong>{formatRupiah(systemCashToday)}</strong>
            </div>

            <div className="field">
              <label htmlFor="physical-cash">Uang Fisik di Laci (Rp bulat)</label>
              <input
                id="physical-cash"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="0"
                value={physicalCashInput}
                onChange={(e) => {
                  setPhysicalCashInput(e.target.value.replace(/\D/g, ''))
                  setShiftClosedNote('')
                }}
              />
            </div>

            {cashDiff !== null ? (
              <div
                className={
                  cashDiff === 0
                    ? 'shift-diff ok'
                    : cashDiff > 0
                      ? 'shift-diff over'
                      : 'shift-diff short'
                }
              >
                <span>Selisih</span>
                <strong>
                  {cashDiff === 0
                    ? 'Pas (Rp 0)'
                    : cashDiff > 0
                      ? `Lebih ${formatRupiah(cashDiff)}`
                      : `Kurang ${formatRupiah(Math.abs(cashDiff))}`}
                </strong>
              </div>
            ) : null}

            <button
              type="submit"
              className="btn-primary"
              disabled={parsedPhysicalCash === null}
            >
              Catat Tutup Shift
            </button>

            {shiftClosedNote ? (
              <div className="success-box" role="status">
                {shiftClosedNote}
              </div>
            ) : null}
          </form>
        </section>
      </div>
    </div>
  )
}
