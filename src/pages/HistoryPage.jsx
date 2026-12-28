import { useCallback, useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { supabase } from '../lib/supabase.js'
import {
  formatCoffeeOption,
  formatRupiah,
  formatWibDateTime,
  getOrderTypeLabel,
  getPaymentMethodLabel,
  getWibDateKey,
} from '../lib/format.js'

function getTransactionCode(tx) {
  return tx.transaction_number || tx.id.slice(0, 8).toUpperCase()
}

function getItemCount(tx) {
  return (tx.transaction_items ?? []).reduce(
    (sum, item) => sum + (item.quantity ?? 0),
    0
  )
}

export default function HistoryPage({ profile }) {
  const isAdmin = profile?.role === 'admin'

  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedTx, setSelectedTx] = useState(null)

  const loadHistory = useCallback(async () => {
    setLoading(true)
    setLoadError('')

    const { data, error } = await supabase
      .from('transactions')
      .select(
        'id, transaction_number, payment_method, order_type, customer_name, table_number, subtotal_amount, discount_amount, tax_amount, total_amount, cash_received, change_amount, created_at, profiles(full_name), transaction_items(id, product_name, unit_price, quantity, temperature, sugar_level, subtotal)'
      )
      .order('created_at', { ascending: false })

    if (error) {
      setLoadError(`Gagal memuat riwayat transaksi: ${error.message}`)
      setTransactions([])
    } else {
      setTransactions(data ?? [])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  useEffect(() => {
    if (!selectedTx) return
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setSelectedTx(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedTx])

  const todaySummary = useMemo(() => {
    if (!isAdmin) return null
    const todayWib = getWibDateKey(new Date())
    const todayList = transactions.filter(
      (tx) => getWibDateKey(tx.created_at) === todayWib
    )
    const totalSales = todayList.reduce(
      (sum, tx) => sum + (tx.total_amount ?? 0),
      0
    )
    return {
      dateKey: todayWib,
      transactions: todayList,
      count: todayList.length,
      totalSales,
    }
  }, [isAdmin, transactions])

  function handleExportExcel() {
    if (!todaySummary || todaySummary.transactions.length === 0) return

    const summaryRows = [
      { Keterangan: 'Toko', Nilai: 'cofee&chill' },
      { Keterangan: 'Tanggal Laporan (WIB)', Nilai: todaySummary.dateKey },
      { Keterangan: 'Jumlah Transaksi', Nilai: todaySummary.count },
      { Keterangan: 'Total Penjualan (Rp)', Nilai: todaySummary.totalSales },
    ]

    const detailRows = []
    for (const tx of todaySummary.transactions) {
      const code = getTransactionCode(tx)
      const timeWib = formatWibDateTime(tx.created_at)
      const cashierName = tx.profiles?.full_name || '-'
      const paymentLabel = getPaymentMethodLabel(tx.payment_method)
      const orderLabel = getOrderTypeLabel(tx.order_type)
      const customerLabel = tx.customer_name || '-'
      const tableLabel = tx.table_number || '-'
      const items = tx.transaction_items ?? []

      if (items.length === 0) {
        detailRows.push({
          'No. Transaksi': code,
          'Waktu (WIB)': timeWib,
          Kasir: cashierName,
          'Tipe Pesanan': orderLabel,
          Pelanggan: customerLabel,
          'No. Meja': tableLabel,
          'Metode Bayar': paymentLabel,
          Produk: '-',
          Opsi: '-',
          Qty: 0,
          'Harga Satuan (Rp)': 0,
          'Subtotal Item (Rp)': 0,
          'Subtotal Transaksi (Rp)': tx.subtotal_amount || tx.total_amount,
          'Diskon (Rp)': tx.discount_amount ?? 0,
          'PB1 10% (Rp)': tx.tax_amount ?? 0,
          'Total Transaksi (Rp)': tx.total_amount,
          'Tunai / Bayar (Rp)': tx.cash_received,
          'Kembalian (Rp)': tx.change_amount,
        })
        continue
      }

      items.forEach((item, index) => {
        detailRows.push({
          'No. Transaksi': code,
          'Waktu (WIB)': timeWib,
          Kasir: cashierName,
          'Tipe Pesanan': orderLabel,
          Pelanggan: customerLabel,
          'No. Meja': tableLabel,
          'Metode Bayar': paymentLabel,
          Produk: item.product_name,
          Opsi: formatCoffeeOption(item.temperature, item.sugar_level) || '-',
          Qty: item.quantity,
          'Harga Satuan (Rp)': item.unit_price,
          'Subtotal Item (Rp)': item.subtotal,
          'Subtotal Transaksi (Rp)':
            index === 0 ? tx.subtotal_amount || tx.total_amount : '',
          'Diskon (Rp)': index === 0 ? (tx.discount_amount ?? 0) : '',
          'PB1 10% (Rp)': index === 0 ? (tx.tax_amount ?? 0) : '',
          'Total Transaksi (Rp)': index === 0 ? tx.total_amount : '',
          'Tunai / Bayar (Rp)': index === 0 ? tx.cash_received : '',
          'Kembalian (Rp)': index === 0 ? tx.change_amount : '',
        })
      })
    }

    const wb = XLSX.utils.book_new()
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows)
    wsSummary['!cols'] = [{ wch: 24 }, { wch: 22 }]
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan')

    const wsDetails = XLSX.utils.json_to_sheet(detailRows)
    wsDetails['!cols'] = [
      { wch: 18 },
      { wch: 22 },
      { wch: 18 },
      { wch: 14 },
      { wch: 18 },
      { wch: 10 },
      { wch: 14 },
      { wch: 24 },
      { wch: 20 },
      { wch: 6 },
      { wch: 18 },
      { wch: 18 },
      { wch: 22 },
      { wch: 14 },
      { wch: 14 },
      { wch: 20 },
      { wch: 18 },
      { wch: 16 },
    ]
    XLSX.utils.book_append_sheet(wb, wsDetails, 'Detail Transaksi')

    XLSX.writeFile(wb, `laporan-cofee-and-chill-${todaySummary.dateKey}.xlsx`)
  }

  return (
    <div className="history-layout">
      {isAdmin && todaySummary ? (
        <section aria-labelledby="today-report-heading">
          <div className="report-header">
            <h2 id="today-report-heading" className="section-heading">
              Laporan Hari Ini (WIB)
            </h2>
            <button
              type="button"
              className="btn-primary"
              onClick={handleExportExcel}
              disabled={loading || todaySummary.count === 0}
            >
              Export Excel (.xlsx)
            </button>
          </div>
          <div className="summary-grid">
            <div className="summary-card">
              <span className="summary-label">Jumlah Transaksi</span>
              <strong className="summary-value">{todaySummary.count}</strong>
            </div>
            <div className="summary-card">
              <span className="summary-label">Total Penjualan</span>
              <strong className="summary-value">
                {formatRupiah(todaySummary.totalSales)}
              </strong>
            </div>
          </div>
        </section>
      ) : null}

      <section className="panel" aria-labelledby="history-heading">
        <div className="panel-header">
          <div>
            <h1 id="history-heading" className="panel-title">
              Riwayat Transaksi
            </h1>
            <p className="panel-subtitle">
              Transaksi terbaru di atas. Klik baris untuk melihat detail.
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={loadHistory}
            disabled={loading}
          >
            Muat Ulang
          </button>
        </div>

        {loadError ? (
          <div className="error-box" role="alert">
            {loadError}
          </div>
        ) : null}

        {loading ? (
          <p className="state-message">Memuat…</p>
        ) : transactions.length === 0 ? (
          <p className="state-message">Belum ada transaksi</p>
        ) : (
          <div className="history-list">
            {transactions.map((tx) => {
              const code = getTransactionCode(tx)
              const itemCount = getItemCount(tx)
              return (
                <button
                  key={tx.id}
                  type="button"
                  className="history-row"
                  onClick={() => setSelectedTx(tx)}
                >
                  <div className="history-row-main">
                    <div className="history-code-line">
                      <span className="history-code">{code}</span>
                      <span className="status-badge active">
                        {getPaymentMethodLabel(tx.payment_method)}
                      </span>
                    </div>
                    <span className="history-time">
                      {formatWibDateTime(tx.created_at)} ·{' '}
                      {getOrderTypeLabel(tx.order_type)}
                      {tx.customer_name ? ` · ${tx.customer_name}` : ''}
                    </span>
                  </div>
                  <div className="history-row-right">
                    <span className="history-count">{itemCount} item</span>
                    <strong className="history-total">
                      {formatRupiah(tx.total_amount)}
                    </strong>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {selectedTx ? (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tx-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTx(null)
          }}
        >
          <div className="modal-card detail-modal">
            <div className="modal-head">
              <div>
                <h2 id="tx-detail-title" className="panel-title">
                  {getTransactionCode(selectedTx)}
                </h2>
                <p className="panel-subtitle">
                  {formatWibDateTime(selectedTx.created_at)} ·{' '}
                  {getOrderTypeLabel(selectedTx.order_type)} ·{' '}
                  {getPaymentMethodLabel(selectedTx.payment_method)}
                </p>
                {selectedTx.profiles?.full_name ||
                selectedTx.customer_name ||
                selectedTx.table_number ? (
                  <p className="panel-subtitle">
                    {selectedTx.profiles?.full_name
                      ? `Kasir: ${selectedTx.profiles.full_name}`
                      : ''}
                    {selectedTx.customer_name
                      ? ` · Pelanggan: ${selectedTx.customer_name}`
                      : ''}
                    {selectedTx.table_number
                      ? ` · Meja ${selectedTx.table_number}`
                      : ''}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                className="qty-btn"
                aria-label="Tutup detail"
                onClick={() => setSelectedTx(null)}
              >
                ×
              </button>
            </div>

            <div className="detail-items">
              {(selectedTx.transaction_items ?? []).map((item) => {
                const optionLabel = formatCoffeeOption(
                  item.temperature,
                  item.sugar_level
                )
                return (
                  <div key={item.id} className="detail-item-row">
                    <div className="detail-item-info">
                      <span className="cart-item-name">
                        {item.product_name}
                      </span>
                      {optionLabel ? (
                        <span className="cart-item-opt">{optionLabel}</span>
                      ) : null}
                      <span className="cart-item-sub">
                        {formatRupiah(item.unit_price)} × {item.quantity}
                      </span>
                    </div>
                    <strong>{formatRupiah(item.subtotal)}</strong>
                  </div>
                )
              })}
            </div>

            <div className="detail-totals">
              {selectedTx.subtotal_amount ? (
                <div className="detail-total-line">
                  <span>Subtotal</span>
                  <span>{formatRupiah(selectedTx.subtotal_amount)}</span>
                </div>
              ) : null}
              {selectedTx.discount_amount > 0 ? (
                <div className="detail-total-line">
                  <span>Diskon</span>
                  <span>−{formatRupiah(selectedTx.discount_amount)}</span>
                </div>
              ) : null}
              {selectedTx.tax_amount > 0 ? (
                <div className="detail-total-line">
                  <span>PB1 (10%)</span>
                  <span>{formatRupiah(selectedTx.tax_amount)}</span>
                </div>
              ) : null}
              <div className="detail-total-line">
                <span>Total</span>
                <strong>{formatRupiah(selectedTx.total_amount)}</strong>
              </div>
              {selectedTx.payment_method === 'cash' ||
              !selectedTx.payment_method ? (
                <>
                  <div className="detail-total-line">
                    <span>Tunai</span>
                    <span>{formatRupiah(selectedTx.cash_received)}</span>
                  </div>
                  <div className="detail-total-line">
                    <span>Kembalian</span>
                    <span>{formatRupiah(selectedTx.change_amount)}</span>
                  </div>
                </>
              ) : null}
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => setSelectedTx(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
