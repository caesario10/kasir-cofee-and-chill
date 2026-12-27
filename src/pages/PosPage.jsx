import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import {
  formatCoffeeOption,
  formatRupiah,
  formatWibDateTime,
  getCategoryLabel,
} from '../lib/format.js'

const TEMP_OPTIONS = [
  { value: 'cold', label: 'Cold' },
  { value: 'hot', label: 'Hot' },
]

const SUGAR_OPTIONS = [
  { value: 'normal', label: 'Normal Sugar' },
  { value: 'less', label: 'Less Sugar' },
  { value: 'no', label: 'No Sugar' },
]

const QUICK_CASH_AMOUNTS = [
  { label: '10rb', value: 10000 },
  { label: '20rb', value: 20000 },
  { label: '50rb', value: 50000 },
  { label: '100rb', value: 100000 },
]

function buildCartKey(productId, temperature, sugarLevel) {
  return `${productId}__${temperature ?? 'none'}__${sugarLevel ?? 'none'}`
}

function formatOptionTag(temperature, sugarLevel) {
  if (!temperature && !sugarLevel) return ''
  const tempLabel = temperature === 'hot' ? 'Hot' : 'Cold'
  const sugarMap = {
    normal: 'Normal Sugar',
    less: 'Less Sugar',
    no: 'No Sugar',
  }
  return `${tempLabel} · ${sugarMap[sugarLevel] ?? 'Normal Sugar'}`
}

export default function PosPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const [cart, setCart] = useState([])
  const [cashInput, setCashInput] = useState('')
  const [checkoutError, setCheckoutError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [receipt, setReceipt] = useState(null)

  const [coffeePicker, setCoffeePicker] = useState(null)
  const [selectedTemp, setSelectedTemp] = useState('cold')
  const [selectedSugar, setSelectedSugar] = useState('normal')
  const [pickerQty, setPickerQty] = useState(1)

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setLoadError('')

    const { data, error } = await supabase
      .from('products')
      .select('id, name, category, price, stock, is_active')
      .eq('is_active', true)
      .order('name', { ascending: true })

    if (error) {
      setLoadError(`Gagal memuat menu: ${error.message}`)
      setProducts([])
    } else {
      setProducts(data ?? [])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  useEffect(() => {
    if (!coffeePicker) return
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setCoffeePicker(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [coffeePicker])

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return products.filter((item) => {
      const matchCategory =
        categoryFilter === 'all' || item.category === categoryFilter
      const matchSearch =
        !keyword || item.name.toLowerCase().includes(keyword)
      return matchCategory && matchSearch
    })
  }, [products, search, categoryFilter])

  const qtyInCartByProduct = useMemo(() => {
    const map = {}
    for (const item of cart) {
      map[item.productId] = (map[item.productId] ?? 0) + item.quantity
    }
    return map
  }, [cart])

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  }, [cart])

  const parsedCash = useMemo(() => {
    const trimmed = cashInput.trim()
    if (!/^\d+$/.test(trimmed)) return null
    const val = Number.parseInt(trimmed, 10)
    return Number.isSafeInteger(val) ? val : null
  }, [cashInput])

  const shortageAmount =
    cartTotal > 0 && parsedCash !== null && parsedCash < cartTotal
      ? cartTotal - parsedCash
      : null

  const changeAmount =
    cartTotal > 0 && parsedCash !== null && parsedCash >= cartTotal
      ? parsedCash - cartTotal
      : null

  const isSaveDisabled =
    submitting ||
    cart.length === 0 ||
    parsedCash === null ||
    parsedCash < cartTotal

  function addItemToCart(
    product,
    temperature = null,
    sugarLevel = null,
    qtyToAdd = 1
  ) {
    setReceipt(null)
    setCheckoutError('')

    const usedQty = qtyInCartByProduct[product.id] ?? 0
    const remaining = product.stock - usedQty
    if (remaining <= 0 || qtyToAdd > remaining) {
      setCheckoutError(
        `Stok "${product.name}" tersisa ${product.stock}, tidak bisa ditambah lagi.`
      )
      return
    }

    const key = buildCartKey(product.id, temperature, sugarLevel)

    setCart((prev) => {
      const existing = prev.find((row) => row.key === key)
      if (existing) {
        return prev.map((row) =>
          row.key === key
            ? { ...row, quantity: row.quantity + qtyToAdd }
            : row
        )
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          temperature,
          sugarLevel,
          quantity: qtyToAdd,
        },
      ]
    })
  }

  function handleSelectProduct(product) {
    if (product.stock <= 0) return

    const usedQty = qtyInCartByProduct[product.id] ?? 0
    if (usedQty >= product.stock) {
      setCheckoutError(
        `Stok "${product.name}" tersisa ${product.stock}, sudah maksimal di keranjang.`
      )
      return
    }

    if (product.category === 'coffee') {
      setCoffeePicker(product)
      setSelectedTemp('cold')
      setSelectedSugar('normal')
      setPickerQty(1)
      return
    }

    addItemToCart(product, null, null, 1)
  }

  function handleConfirmCoffee(event) {
    event.preventDefault()
    if (!coffeePicker) return
    addItemToCart(coffeePicker, selectedTemp, selectedSugar, pickerQty)
    setCoffeePicker(null)
  }

  function updateCartQty(itemKey, delta) {
    setCheckoutError('')
    const target = cart.find((row) => row.key === itemKey)
    if (!target) return

    if (delta > 0) {
      const product = products.find((p) => p.id === target.productId)
      const maxStock = product?.stock ?? 0
      const usedQty = qtyInCartByProduct[target.productId] ?? 0
      if (usedQty >= maxStock) {
        setCheckoutError(
          `Stok "${target.name}" tersisa ${maxStock}, tidak bisa ditambah lagi.`
        )
        return
      }
    }

    setCart((prev) =>
      prev
        .map((row) =>
          row.key === itemKey ? { ...row, quantity: row.quantity + delta } : row
        )
        .filter((row) => row.quantity > 0)
    )
  }

  function removeCartItem(itemKey) {
    setCheckoutError('')
    setCart((prev) => prev.filter((row) => row.key !== itemKey))
  }

  function handleCashChange(raw) {
    const digitsOnly = raw.replace(/\D/g, '')
    setCashInput(digitsOnly)
    setCheckoutError('')
  }

  async function handleCheckout(event) {
    event.preventDefault()
    if (isSaveDisabled) return

    setCheckoutError('')
    setSubmitting(true)

    const payloadItems = cart.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
      temperature: item.temperature,
      sugar_level: item.sugarLevel,
    }))

    const receiptItems = cart.map((item) => ({
      key: item.key,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      optionLabel: formatCoffeeOption(item.temperature, item.sugarLevel),
      subtotal: item.price * item.quantity,
    }))

    const { data, error } = await supabase.rpc('create_pos_transaction', {
      p_cash_received: parsedCash,
      p_items: payloadItems,
    })

    setSubmitting(false)

    if (error) {
      setCheckoutError(error.message || 'Gagal menyimpan transaksi.')
      return
    }

    setReceipt({
      transactionNumber: data?.transaction_number ?? '',
      createdAt: new Date().toISOString(),
      items: receiptItems,
      totalAmount: data?.total_amount ?? cartTotal,
      cashReceived: data?.cash_received ?? parsedCash,
      changeAmount: data?.change_amount ?? parsedCash - cartTotal,
    })
    setCart([])
    setCashInput('')
    await loadProducts()
  }

  const pickerMaxRemaining = coffeePicker
    ? Math.max(0, coffeePicker.stock - (qtyInCartByProduct[coffeePicker.id] ?? 0))
    : 0

  return (
    <div className="pos-grid">
      <section className="panel" aria-labelledby="pos-menu-heading">
        <div className="panel-header">
          <div>
            <h1 id="pos-menu-heading" className="panel-title">
              Layar Kasir
            </h1>
            <p className="panel-subtitle">
              Cari lalu klik menu aktif untuk masuk ke keranjang.
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={loadProducts}
            disabled={loading}
          >
            Muat Ulang
          </button>
        </div>

        <div className="pos-toolbar">
          <input
            type="search"
            aria-label="Cari produk aktif"
            className="search-input"
            placeholder="Cari menu (kopi, dessert...)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="filter-tabs" role="tablist" aria-label="Filter kategori menu">
            {[
              { key: 'all', label: 'Semua' },
              { key: 'coffee', label: 'Coffee' },
              { key: 'dessert', label: 'Dessert' },
              { key: 'other', label: 'Lainnya' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={categoryFilter === tab.key}
                className={
                  categoryFilter === tab.key
                    ? 'filter-tab active'
                    : 'filter-tab'
                }
                onClick={() => setCategoryFilter(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loadError ? (
          <div className="error-box" role="alert">
            {loadError}
          </div>
        ) : null}

        {loading ? (
          <p className="state-message">Memuat…</p>
        ) : filteredProducts.length === 0 ? (
          <p className="state-message">Belum ada produk</p>
        ) : (
          <div className="menu-grid">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0
              const inCart = qtyInCartByProduct[product.id] ?? 0
              return (
                <button
                  key={product.id}
                  type="button"
                  className={
                    outOfStock ? 'menu-card out-of-stock' : 'menu-card'
                  }
                  disabled={outOfStock}
                  onClick={() => handleSelectProduct(product)}
                >
                  <div className="menu-card-top">
                    <span className="menu-category">
                      {getCategoryLabel(product.category)}
                    </span>
                    {outOfStock ? (
                      <span className="status-badge inactive">Stok Habis</span>
                    ) : (
                      <span className="menu-stock">
                        Stok: {product.stock}
                        {inCart > 0 ? ` (${inCart})` : ''}
                      </span>
                    )}
                  </div>
                  <span className="menu-name">{product.name}</span>
                  <span className="menu-price">
                    {formatRupiah(product.price)}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </section>

      <aside
        className={
          receipt ? 'panel cart-panel receipt-mode' : 'panel cart-panel'
        }
        aria-labelledby="cart-heading"
      >
        {receipt ? (
          <div className="receipt-sheet" role="status">
            <div className="receipt-brand">
              <span className="brand-mark">cofee&amp;chill</span>
              <span className="receipt-tagline">Struk Pembayaran Tunai</span>
            </div>

            <div className="receipt-meta">
              <div>
                <span>No. Transaksi</span>
                <strong>{receipt.transactionNumber || '-'}</strong>
              </div>
              <div>
                <span>Waktu</span>
                <span>{formatWibDateTime(receipt.createdAt)}</span>
              </div>
            </div>

            <div className="receipt-divider" />

            <div className="receipt-items">
              {receipt.items.map((item) => (
                <div key={item.key} className="receipt-item">
                  <div className="receipt-item-main">
                    <span className="receipt-item-name">{item.name}</span>
                    {item.optionLabel ? (
                      <span className="receipt-item-opt">
                        {item.optionLabel}
                      </span>
                    ) : null}
                    <span className="receipt-item-calc">
                      {item.quantity} × {formatRupiah(item.price)}
                    </span>
                  </div>
                  <strong>{formatRupiah(item.subtotal)}</strong>
                </div>
              ))}
            </div>

            <div className="receipt-divider" />

            <div className="receipt-totals">
              <div className="receipt-total-row grand">
                <span>Total</span>
                <strong>{formatRupiah(receipt.totalAmount)}</strong>
              </div>
              <div className="receipt-total-row">
                <span>Tunai</span>
                <span>{formatRupiah(receipt.cashReceived)}</span>
              </div>
              <div className="receipt-total-row">
                <span>Kembalian</span>
                <strong>{formatRupiah(receipt.changeAmount)}</strong>
              </div>
            </div>

            <p className="receipt-footer-note">
              Terima kasih telah berkunjung ke cofee&amp;chill
            </p>

            <div className="receipt-actions no-print">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => window.print()}
              >
                Cetak / Simpan PDF
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setReceipt(null)}
              >
                Transaksi Baru
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="panel-header">
              <h2 id="cart-heading" className="panel-title">
                Keranjang &amp; Bayar
              </h2>
              {cart.length > 0 ? (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setCart([])
                    setCheckoutError('')
                  }}
                  disabled={submitting}
                >
                  Kosongkan
                </button>
              ) : null}
            </div>

            {cart.length === 0 ? (
              <p className="state-message">Keranjang masih kosong.</p>
            ) : (
              <div className="cart-items">
                {cart.map((item) => {
                  const optionLabel = formatOptionTag(
                    item.temperature,
                    item.sugarLevel
                  )
                  return (
                    <div key={item.key} className="cart-row">
                      <div className="cart-item-info">
                        <span className="cart-item-name">{item.name}</span>
                        {optionLabel ? (
                          <span className="cart-item-opt">{optionLabel}</span>
                        ) : null}
                        <span className="cart-item-sub">
                          {formatRupiah(item.price)} × {item.quantity} ={' '}
                          <strong>
                            {formatRupiah(item.price * item.quantity)}
                          </strong>
                        </span>
                      </div>

                      <div className="qty-controls">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Kurangi ${item.name}`}
                          onClick={() => updateCartQty(item.key, -1)}
                          disabled={submitting}
                        >
                          −
                        </button>
                        <span className="qty-val">{item.quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label={`Tambah ${item.name}`}
                          onClick={() => updateCartQty(item.key, 1)}
                          disabled={submitting}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="qty-btn danger"
                          aria-label={`Hapus ${item.name}`}
                          onClick={() => removeCartItem(item.key)}
                          disabled={submitting}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <form className="checkout-box" onSubmit={handleCheckout} noValidate>
              <div className="total-row">
                <span>Total</span>
                <strong>{formatRupiah(cartTotal)}</strong>
              </div>

              <div className="field">
                <label htmlFor="cash-received">Uang Diterima (Rp bulat)</label>
                <input
                  id="cash-received"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="0"
                  value={cashInput}
                  onChange={(e) => handleCashChange(e.target.value)}
                  disabled={submitting || cart.length === 0}
                />
              </div>

              <div className="quick-cash">
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={submitting || cartTotal === 0}
                  onClick={() => {
                    setCashInput(String(cartTotal))
                    setCheckoutError('')
                  }}
                >
                  Uang pas
                </button>
                {QUICK_CASH_AMOUNTS.map((btn) => (
                  <button
                    key={btn.value}
                    type="button"
                    className="btn-ghost"
                    disabled={submitting || cartTotal === 0}
                    onClick={() => {
                      setCashInput(String(btn.value))
                      setCheckoutError('')
                    }}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {shortageAmount !== null ? (
                <div className="change-row short" role="status">
                  <span>Uang kurang {formatRupiah(shortageAmount)}</span>
                </div>
              ) : changeAmount !== null ? (
                <div className="change-row ok">
                  <span>Kembalian</span>
                  <strong>{formatRupiah(changeAmount)}</strong>
                </div>
              ) : null}

              {checkoutError ? (
                <div className="error-box" role="alert">
                  {checkoutError}
                </div>
              ) : null}

              <button
                type="submit"
                className="btn-primary"
                disabled={isSaveDisabled}
              >
                {submitting ? 'Menyimpan…' : 'Simpan'}
              </button>
            </form>
          </>
        )}
      </aside>

      {coffeePicker ? (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="coffee-option-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCoffeePicker(null)
          }}
        >
          <form className="modal-card" onSubmit={handleConfirmCoffee}>
            <div className="modal-head">
              <div>
                <h2 id="coffee-option-title" className="panel-title">
                  {coffeePicker.name}
                </h2>
                <p className="panel-subtitle">
                  {formatRupiah(coffeePicker.price)} · Sisa stok {pickerMaxRemaining}
                </p>
              </div>
              <button
                type="button"
                className="qty-btn"
                aria-label="Tutup pilihan"
                onClick={() => setCoffeePicker(null)}
              >
                ×
              </button>
            </div>

            <div className="option-group">
              <span className="option-label">Suhu</span>
              <div className="option-pills">
                {TEMP_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selectedTemp === opt.value}
                    className={
                      selectedTemp === opt.value
                        ? 'option-pill active'
                        : 'option-pill'
                    }
                    onClick={() => setSelectedTemp(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="option-group">
              <span className="option-label">Tingkat Gula</span>
              <div className="option-pills">
                {SUGAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selectedSugar === opt.value}
                    className={
                      selectedSugar === opt.value
                        ? 'option-pill active'
                        : 'option-pill'
                    }
                    onClick={() => setSelectedSugar(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="option-group">
              <span className="option-label">Jumlah</span>
              <div className="qty-controls">
                <button
                  type="button"
                  className="qty-btn"
                  aria-label="Kurangi jumlah"
                  disabled={pickerQty <= 1}
                  onClick={() => setPickerQty((q) => Math.max(1, q - 1))}
                >
                  −
                </button>
                <span className="qty-val">{pickerQty}</span>
                <button
                  type="button"
                  className="qty-btn"
                  aria-label="Tambah jumlah"
                  disabled={pickerQty >= pickerMaxRemaining}
                  onClick={() =>
                    setPickerQty((q) => Math.min(pickerMaxRemaining, q + 1))
                  }
                >
                  +
                </button>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setCoffeePicker(null)}
              >
                Batal
              </button>
              <button type="submit" className="btn-primary">
                Tambah · {formatRupiah(coffeePicker.price * pickerQty)}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
