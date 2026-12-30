import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import ProductPhoto from '../components/ProductPhoto.jsx'
import {
  formatCoffeeOption,
  formatRupiah,
  formatWibDateTime,
  getCategoryLabel,
  getOrderTypeLabel,
  getPaymentMethodLabel,
} from '../lib/format.js'

const TEMP_OPTIONS = [
  { value: 'hot', label: 'Hot' },
  { value: 'cold', label: 'Cold' },
]

const SUGAR_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'less', label: 'Less' },
  { value: 'no', label: 'No' },
]

const CATEGORIES = [
  { key: 'all', label: 'Semua' },
  { key: 'coffee', label: 'Coffee' },
  { key: 'dessert', label: 'Dessert' },
  { key: 'other', label: 'Lainnya' },
]

const QUICK_CASH_AMOUNTS = [
  { label: '10rb', value: 10000 },
  { label: '20rb', value: 20000 },
  { label: '50rb', value: 50000 },
  { label: '100rb', value: 100000 },
]

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Tunai' },
  { value: 'qris', label: 'QRIS' },
  { value: 'transfer', label: 'Transfer' },
]

const HELD_STORAGE_KEY = 'cofee_chill_held_orders_v1'

function loadInitialHeldOrders() {
  try {
    const raw = localStorage.getItem(HELD_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function CategoryIcon({ category }) {
  if (category === 'coffee') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      </svg>
    )
  }
  if (category === 'dessert') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" />
        <path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1" />
        <path d="M2 21h20" />
        <path d="M7 8v3" />
        <path d="M12 8v3" />
        <path d="M17 8v3" />
      </svg>
    )
  }
  if (category === 'other') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12h8" />
        <path d="M12 8v8" />
      </svg>
    )
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  )
}

function DummyQrCode() {
  return (
    <svg
      className="qris-svg"
      viewBox="0 0 120 120"
      width="180"
      height="180"
      role="img"
      aria-label="Kode QRIS Pembayaran"
    >
      <rect width="120" height="120" rx="8" fill="#ffffff" />
      <rect x="10" y="10" width="28" height="28" fill="#1f1916" />
      <rect x="15" y="15" width="18" height="18" fill="#ffffff" />
      <rect x="19" y="19" width="10" height="10" fill="#1f1916" />

      <rect x="82" y="10" width="28" height="28" fill="#1f1916" />
      <rect x="87" y="15" width="18" height="18" fill="#ffffff" />
      <rect x="91" y="19" width="10" height="10" fill="#1f1916" />

      <rect x="10" y="82" width="28" height="28" fill="#1f1916" />
      <rect x="15" y="87" width="18" height="18" fill="#ffffff" />
      <rect x="19" y="91" width="10" height="10" fill="#1f1916" />

      <rect x="46" y="12" width="8" height="8" fill="#1f1916" />
      <rect x="62" y="12" width="12" height="8" fill="#1f1916" />
      <rect x="46" y="26" width="14" height="8" fill="#1f1916" />
      <rect x="68" y="28" width="8" height="10" fill="#1f1916" />

      <rect x="12" y="46" width="10" height="10" fill="#1f1916" />
      <rect x="28" y="50" width="14" height="8" fill="#1f1916" />
      <rect x="48" y="46" width="22" height="22" rx="3" fill="#6b3e26" />
      <rect x="54" y="52" width="10" height="10" fill="#ffffff" />
      <rect x="76" y="48" width="12" height="8" fill="#1f1916" />
      <rect x="96" y="46" width="14" height="14" fill="#1f1916" />

      <rect x="14" y="64" width="12" height="10" fill="#1f1916" />
      <rect x="34" y="66" width="8" height="10" fill="#1f1916" />
      <rect x="76" y="64" width="10" height="12" fill="#1f1916" />
      <rect x="94" y="68" width="14" height="8" fill="#1f1916" />

      <rect x="46" y="84" width="12" height="10" fill="#1f1916" />
      <rect x="66" y="82" width="10" height="14" fill="#1f1916" />
      <rect x="84" y="84" width="12" height="12" fill="#1f1916" />
      <rect x="102" y="84" width="8" height="26" fill="#1f1916" />
      <rect x="48" y="100" width="24" height="10" fill="#1f1916" />
      <rect x="80" y="102" width="14" height="8" fill="#1f1916" />
    </svg>
  )
}

function buildCartKey(productId, temperature, sugarLevel) {
  return `${productId}__${temperature ?? 'none'}__${sugarLevel ?? 'none'}`
}

export default function PosPage({ profile }) {
  const isAdmin = profile?.role === 'admin'
  const [thermalWidth, setThermalWidth] = useState('58mm')

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [coffeeSelections, setCoffeeSelections] = useState({})

  const [cart, setCart] = useState([])
  const [orderType, setOrderType] = useState('takeaway')
  const [customerName, setCustomerName] = useState('')
  const [tableNumber, setTableNumber] = useState('')

  const [discountType, setDiscountType] = useState('percent')
  const [discountInput, setDiscountInput] = useState('')
  const [taxEnabled, setTaxEnabled] = useState(false)

  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [cashInput, setCashInput] = useState('')
  const [qrisModalOpen, setQrisModalOpen] = useState(false)
  const [qrisStage, setQrisStage] = useState('qr')
  const [pendingReceipt, setPendingReceipt] = useState(null)
  const qrisTimerRef = useRef(null)

  const [heldOrders, setHeldOrders] = useState(loadInitialHeldOrders)
  const [checkoutError, setCheckoutError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [receipt, setReceipt] = useState(null)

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
    try {
      localStorage.setItem(HELD_STORAGE_KEY, JSON.stringify(heldOrders))
    } catch {
      // Abaikan jika storage browser penuh/diblokir
    }
  }, [heldOrders])

  useEffect(() => {
    return () => {
      if (qrisTimerRef.current) {
        clearTimeout(qrisTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!qrisModalOpen) return
    function onKeyDown(e) {
      if (e.key === 'Escape' && !submitting && qrisStage === 'qr') {
        setQrisModalOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [qrisModalOpen, submitting, qrisStage])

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

  const subtotalAmount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  }, [cart])

  const parsedDiscountValue = useMemo(() => {
    const trimmed = discountInput.trim()
    if (!/^\d+$/.test(trimmed)) return 0
    const val = Number.parseInt(trimmed, 10)
    return Number.isSafeInteger(val) && val > 0 ? val : 0
  }, [discountInput])

  const discountAmount = useMemo(() => {
    if (subtotalAmount <= 0 || parsedDiscountValue <= 0) return 0
    if (discountType === 'percent') {
      const pct = Math.min(parsedDiscountValue, 100)
      return Math.round((subtotalAmount * pct) / 100)
    }
    return Math.min(parsedDiscountValue, subtotalAmount)
  }, [subtotalAmount, discountType, parsedDiscountValue])

  const afterDiscount = Math.max(0, subtotalAmount - discountAmount)
  const taxAmount = taxEnabled ? Math.round(afterDiscount * 0.1) : 0
  const grandTotal = afterDiscount + taxAmount

  const parsedCash = useMemo(() => {
    const trimmed = cashInput.trim()
    if (!/^\d+$/.test(trimmed)) return null
    const val = Number.parseInt(trimmed, 10)
    return Number.isSafeInteger(val) ? val : null
  }, [cashInput])

  const shortageAmount =
    paymentMethod === 'cash' &&
    grandTotal > 0 &&
    parsedCash !== null &&
    parsedCash < grandTotal
      ? grandTotal - parsedCash
      : null

  const changeAmount =
    paymentMethod === 'cash' &&
    grandTotal > 0 &&
    parsedCash !== null &&
    parsedCash >= grandTotal
      ? parsedCash - grandTotal
      : null

  const isSaveDisabled =
    submitting ||
    cart.length === 0 ||
    grandTotal <= 0 ||
    (paymentMethod === 'cash' &&
      (parsedCash === null || parsedCash < grandTotal))

  function getCoffeeChoice(productId) {
    return coffeeSelections[productId] ?? { temp: 'cold', sugar: 'normal' }
  }

  function updateCoffeeChoice(productId, patch) {
    setCoffeeSelections((prev) => ({
      ...prev,
      [productId]: {
        ...(prev[productId] ?? { temp: 'cold', sugar: 'normal' }),
        ...patch,
      },
    }))
  }

  function addItemToCart(product) {
    if (product.stock <= 0) return

    setReceipt(null)
    setCheckoutError('')

    const usedQty = qtyInCartByProduct[product.id] ?? 0
    if (usedQty >= product.stock) {
      setCheckoutError(
        `Stok "${product.name}" tersisa ${product.stock}, tidak bisa ditambah lagi.`
      )
      return
    }

    const isCoffee = product.category === 'coffee'
    const choice = isCoffee ? getCoffeeChoice(product.id) : null
    const temperature = isCoffee ? choice.temp : null
    const sugarLevel = isCoffee ? choice.sugar : null
    const key = buildCartKey(product.id, temperature, sugarLevel)

    setCart((prev) => {
      const existing = prev.find((row) => row.key === key)
      if (existing) {
        return prev.map((row) =>
          row.key === key ? { ...row, quantity: row.quantity + 1 } : row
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
          quantity: 1,
        },
      ]
    })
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

  function resetActiveOrder() {
    setCart([])
    setCashInput('')
    setCustomerName('')
    setTableNumber('')
    setOrderType('takeaway')
    setDiscountInput('')
    setTaxEnabled(false)
    setPaymentMethod('cash')
    setCheckoutError('')
  }

  function handleHoldOrder() {
    if (cart.length === 0) return

    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0)
    const labelParts = [
      customerName.trim() || getOrderTypeLabel(orderType),
      orderType === 'dine_in' && tableNumber.trim()
        ? `Meja ${tableNumber.trim()}`
        : '',
    ].filter(Boolean)

    const heldItem = {
      id: `${Date.now()}`,
      label: labelParts.join(' · '),
      createdAt: new Date().toISOString(),
      itemCount,
      totalEstimate: grandTotal,
      cart,
      orderType,
      customerName,
      tableNumber,
      discountType,
      discountInput,
      taxEnabled,
      paymentMethod,
    }

    setHeldOrders((prev) => [heldItem, ...prev])
    resetActiveOrder()
  }

  function handleResumeHeldOrder(held) {
    if (cart.length > 0) {
      setCheckoutError(
        'Kosongkan atau simpan sementara keranjang aktif terlebih dahulu.'
      )
      return
    }

    setReceipt(null)
    setCart(held.cart ?? [])
    setOrderType(held.orderType ?? 'takeaway')
    setCustomerName(held.customerName ?? '')
    setTableNumber(held.tableNumber ?? '')
    setDiscountType(held.discountType ?? 'percent')
    setDiscountInput(held.discountInput ?? '')
    setTaxEnabled(Boolean(held.taxEnabled))
    setPaymentMethod(held.paymentMethod ?? 'cash')
    setCashInput('')
    setCheckoutError('')

    setHeldOrders((prev) => prev.filter((item) => item.id !== held.id))
  }

  function handleDeleteHeldOrder(heldId) {
    setHeldOrders((prev) => prev.filter((item) => item.id !== heldId))
  }

  function handleCashChange(raw) {
    const digitsOnly = raw.replace(/\D/g, '')
    setCashInput(digitsOnly)
    setCheckoutError('')
  }

  function handleDiscountChange(raw) {
    const digitsOnly = raw.replace(/\D/g, '')
    setDiscountInput(digitsOnly)
    setCheckoutError('')
  }

  function finishQrisToReceipt(nextReceipt) {
    if (qrisTimerRef.current) {
      clearTimeout(qrisTimerRef.current)
      qrisTimerRef.current = null
    }
    setQrisModalOpen(false)
    setQrisStage('qr')
    setPendingReceipt(null)
    if (nextReceipt) {
      setReceipt(nextReceipt)
    }
  }

  async function executeCheckout(showSuccessAnimation = false) {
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

    const cashSent = paymentMethod === 'cash' ? parsedCash : grandTotal

    const { data, error } = await supabase.rpc('create_pos_transaction', {
      p_cash_received: cashSent,
      p_items: payloadItems,
      p_payment_method: paymentMethod,
      p_order_type: orderType,
      p_customer_name: customerName.trim() || null,
      p_table_number: orderType === 'dine_in' ? tableNumber.trim() || null : null,
      p_discount_type: parsedDiscountValue > 0 ? discountType : null,
      p_discount_value: parsedDiscountValue,
      p_tax_enabled: taxEnabled,
    })

    setSubmitting(false)

    if (error) {
      setQrisModalOpen(false)
      setQrisStage('qr')
      setCheckoutError(error.message || 'Gagal menyimpan transaksi.')
      return
    }

    const createdReceipt = {
      transactionNumber: data?.transaction_number ?? '',
      createdAt: new Date().toISOString(),
      paymentMethod: data?.payment_method ?? paymentMethod,
      orderType: data?.order_type ?? orderType,
      customerName: data?.customer_name ?? (customerName.trim() || null),
      tableNumber:
        data?.table_number ??
        (orderType === 'dine_in' ? tableNumber.trim() || null : null),
      items: receiptItems,
      subtotalAmount: data?.subtotal_amount ?? subtotalAmount,
      discountAmount: data?.discount_amount ?? discountAmount,
      taxAmount: data?.tax_amount ?? taxAmount,
      totalAmount: data?.total_amount ?? grandTotal,
      cashReceived: data?.cash_received ?? cashSent,
      changeAmount:
        data?.change_amount ??
        (paymentMethod === 'cash' ? parsedCash - grandTotal : 0),
    }

    resetActiveOrder()
    await loadProducts()

    if (showSuccessAnimation) {
      setPendingReceipt(createdReceipt)
      setQrisStage('success')
      qrisTimerRef.current = setTimeout(() => {
        finishQrisToReceipt(createdReceipt)
      }, 1500)
      return
    }

    setQrisModalOpen(false)
    setQrisStage('qr')
    setReceipt(createdReceipt)
  }

  function handleQrisConfirm() {
    if (isSaveDisabled || qrisStage !== 'qr') return
    setQrisStage('verifying')
    qrisTimerRef.current = setTimeout(() => {
      executeCheckout(true)
    }, 1000)
  }

  function handleCheckoutSubmit(event) {
    event.preventDefault()
    if (isSaveDisabled) return

    if (paymentMethod === 'qris') {
      setQrisStage('qr')
      setPendingReceipt(null)
      setQrisModalOpen(true)
      return
    }

    if (paymentMethod === 'transfer') {
      setQrisStage('verifying')
      setPendingReceipt(null)
      setQrisModalOpen(true)
      qrisTimerRef.current = setTimeout(() => {
        executeCheckout(true)
      }, 1000)
      return
    }

    executeCheckout(false)
  }

  return (
    <div className="pos-grid">
      <section className="pos-catalog" aria-labelledby="pos-menu-heading">
        <div className="catalog-head">
          <h1 id="pos-menu-heading" className="catalog-title">
            Pilih Kategori
          </h1>
          <div className="search-wrap">
            <input
              type="search"
              aria-label="Cari produk aktif"
              className="search-input"
              placeholder="Cari menu atau kategori..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="category-strip" role="tablist" aria-label="Filter kategori menu">
          {CATEGORIES.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={categoryFilter === tab.key}
              className={
                categoryFilter === tab.key
                  ? 'category-tile active'
                  : 'category-tile'
              }
              onClick={() => setCategoryFilter(tab.key)}
            >
              <span className="category-icon-box">
                <CategoryIcon category={tab.key} />
              </span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="catalog-subhead">
          <h2>
            {categoryFilter === 'all'
              ? 'Semua Menu'
              : `Menu ${getCategoryLabel(categoryFilter)}`}
          </h2>
          <div className="catalog-subhead-right">
            <span>{filteredProducts.length} Menu</span>
            <button
              type="button"
              className="btn-ghost"
              onClick={loadProducts}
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

        {loading ? (
          <p className="state-message">Memuat…</p>
        ) : filteredProducts.length === 0 ? (
          <p className="state-message">Belum ada produk</p>
        ) : (
          <div key={categoryFilter} className="menu-grid tab-fade">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0
              const inCart = qtyInCartByProduct[product.id] ?? 0
              const isCoffee = product.category === 'coffee'
              const choice = isCoffee ? getCoffeeChoice(product.id) : null
              const atMaxStock = inCart >= product.stock

              return (
                <article
                  key={product.id}
                  className={
                    outOfStock ? 'menu-card out-of-stock' : 'menu-card'
                  }
                >
                  <div className="menu-card-top">
                    <span className="menu-category-pill">
                      {getCategoryLabel(product.category)}
                    </span>
                    {outOfStock ? (
                      <span className="status-badge inactive">Stok Habis</span>
                    ) : (
                      <span className="menu-stock">
                        Stok {product.stock}
                        {inCart > 0 ? ` (${inCart})` : ''}
                      </span>
                    )}
                  </div>

                  <div className="menu-card-main">
                    <ProductPhoto
                      name={product.name}
                      category={product.category}
                      variant="card"
                    />
                    <div className="menu-card-body">
                      <h3 className="menu-name">{product.name}</h3>
                      <p className="menu-price">{formatRupiah(product.price)}</p>
                    </div>
                  </div>

                  {isCoffee && !outOfStock ? (
                    <div className="card-options">
                      <div className="card-opt-row">
                        <span className="card-opt-label">Suhu</span>
                        <div className="card-opt-pills">
                          {TEMP_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={choice.temp === opt.value}
                              className={
                                choice.temp === opt.value
                                  ? 'mini-pill active'
                                  : 'mini-pill'
                              }
                              onClick={() =>
                                updateCoffeeChoice(product.id, {
                                  temp: opt.value,
                                })
                              }
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="card-opt-row">
                        <span className="card-opt-label">Gula</span>
                        <div className="card-opt-pills">
                          {SUGAR_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={choice.sugar === opt.value}
                              className={
                                choice.sugar === opt.value
                                  ? 'mini-pill active'
                                  : 'mini-pill'
                              }
                              onClick={() =>
                                updateCoffeeChoice(product.id, {
                                  sugar: opt.value,
                                })
                              }
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <button
                    type="button"
                    className="btn-primary card-add-btn"
                    disabled={outOfStock || atMaxStock}
                    onClick={() => addItemToCart(product)}
                  >
                    {outOfStock
                      ? 'Stok Habis'
                      : atMaxStock
                        ? 'Stok Maksimal'
                        : 'Tambah ke Keranjang'}
                  </button>
                </article>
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
          <div
            className={`receipt-sheet thermal-${thermalWidth}`}
            role="status"
          >
            <div className="receipt-brand">
              <img
                src="/logo-struk.jpg"
                alt="Cofee & Chill"
                className="receipt-logo-img"
              />
              <span className="receipt-tagline">
                Struk {getOrderTypeLabel(receipt.orderType)} ·{' '}
                {getPaymentMethodLabel(receipt.paymentMethod)}
              </span>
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
              <div>
                <span>Tipe Pesanan</span>
                <span>{getOrderTypeLabel(receipt.orderType)}</span>
              </div>
              {receipt.customerName ? (
                <div>
                  <span>Pelanggan</span>
                  <span>{receipt.customerName}</span>
                </div>
              ) : null}
              {receipt.orderType === 'dine_in' && receipt.tableNumber ? (
                <div>
                  <span>No. Meja</span>
                  <span>{receipt.tableNumber}</span>
                </div>
              ) : null}
              <div>
                <span>Pembayaran</span>
                <strong>{getPaymentMethodLabel(receipt.paymentMethod)}</strong>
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
              <div className="receipt-total-row">
                <span>Subtotal</span>
                <span>{formatRupiah(receipt.subtotalAmount)}</span>
              </div>
              {receipt.discountAmount > 0 ? (
                <div className="receipt-total-row">
                  <span>Diskon</span>
                  <span>−{formatRupiah(receipt.discountAmount)}</span>
                </div>
              ) : null}
              {receipt.taxAmount > 0 ? (
                <div className="receipt-total-row">
                  <span>PB1 10%</span>
                  <span>{formatRupiah(receipt.taxAmount)}</span>
                </div>
              ) : null}
              <div className="receipt-total-row grand">
                <span>Total</span>
                <strong>{formatRupiah(receipt.totalAmount)}</strong>
              </div>
              {receipt.paymentMethod === 'cash' ? (
                <>
                  <div className="receipt-total-row">
                    <span>Tunai</span>
                    <span>{formatRupiah(receipt.cashReceived)}</span>
                  </div>
                  <div className="receipt-total-row">
                    <span>Kembalian</span>
                    <strong>{formatRupiah(receipt.changeAmount)}</strong>
                  </div>
                </>
              ) : null}
            </div>

            <p className="receipt-footer-note">
              Terima kasih telah berkunjung ke cofee&amp;chill
            </p>

            {isAdmin ? (
              <div className="thermal-controls no-print">
                <span className="thermal-label">Ukuran Termal:</span>
                <div className="discount-unit-toggle">
                  <button
                    type="button"
                    className={
                      thermalWidth === '58mm' ? 'unit-btn active' : 'unit-btn'
                    }
                    onClick={() => setThermalWidth('58mm')}
                  >
                    58mm
                  </button>
                  <button
                    type="button"
                    className={
                      thermalWidth === '80mm' ? 'unit-btn active' : 'unit-btn'
                    }
                    onClick={() => setThermalWidth('80mm')}
                  >
                    80mm
                  </button>
                </div>
              </div>
            ) : null}

            <div className="receipt-actions no-print">
              {isAdmin ? (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => window.print()}
                >
                  Cetak Struk Termal ({thermalWidth})
                </button>
              ) : null}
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
                Tagihan
              </h2>
              {cart.length > 0 ? (
                <div className="cart-header-actions">
                  <button
                    type="button"
                    className="btn-ghost btn-compact"
                    onClick={handleHoldOrder}
                    disabled={submitting}
                  >
                    Simpan Sementara (Hold)
                  </button>
                  <button
                    type="button"
                    className="btn-ghost btn-compact"
                    onClick={resetActiveOrder}
                    disabled={submitting}
                  >
                    Kosongkan
                  </button>
                </div>
              ) : null}
            </div>

            {heldOrders.length > 0 ? (
              <div className="held-box" aria-label="Pesanan ditahan">
                <span className="held-title">
                  Pesanan Di-hold ({heldOrders.length})
                </span>
                <div className="held-list">
                  {heldOrders.map((held) => (
                    <div key={held.id} className="held-row">
                      <div className="held-info">
                        <strong>{held.label}</strong>
                        <span>
                          {held.itemCount} item ·{' '}
                          {formatRupiah(held.totalEstimate)}
                        </span>
                      </div>
                      <div className="held-actions">
                        <button
                          type="button"
                          className="mini-pill active"
                          onClick={() => handleResumeHeldOrder(held)}
                          disabled={submitting}
                        >
                          Resume
                        </button>
                        <button
                          type="button"
                          className="mini-pill danger"
                          onClick={() => handleDeleteHeldOrder(held.id)}
                          disabled={submitting}
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="order-meta-box">
              <div
                className="segmented-control"
                role="group"
                aria-label="Tipe Pesanan"
              >
                <button
                  type="button"
                  aria-pressed={orderType === 'takeaway'}
                  className={
                    orderType === 'takeaway'
                      ? 'seg-btn active'
                      : 'seg-btn'
                  }
                  onClick={() => setOrderType('takeaway')}
                  disabled={submitting}
                >
                  Takeaway
                </button>
                <button
                  type="button"
                  aria-pressed={orderType === 'dine_in'}
                  className={
                    orderType === 'dine_in' ? 'seg-btn active' : 'seg-btn'
                  }
                  onClick={() => setOrderType('dine_in')}
                  disabled={submitting}
                >
                  Dine-in
                </button>
              </div>

              <div
                className={
                  orderType === 'dine_in' ? 'customer-row two' : 'customer-row'
                }
              >
                <input
                  type="text"
                  aria-label="Nama Pelanggan (opsional)"
                  placeholder="Nama pelanggan (opsional)"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  disabled={submitting}
                />
                {orderType === 'dine_in' ? (
                  <input
                    type="text"
                    aria-label="Nomor Meja (opsional)"
                    placeholder="No. Meja"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    disabled={submitting}
                  />
                ) : null}
              </div>
            </div>

            {cart.length === 0 ? (
              <p className="state-message">Keranjang masih kosong.</p>
            ) : (
              <div className="cart-items">
                {cart.map((item) => {
                  const optionLabel = formatCoffeeOption(
                    item.temperature,
                    item.sugarLevel
                  )
                  return (
                    <div key={item.key} className="cart-row">
                      <div className="cart-item-lead">
                        <ProductPhoto
                          name={item.name}
                          category={item.category}
                          variant="thumb"
                        />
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

            <form
              className="checkout-box"
              onSubmit={handleCheckoutSubmit}
              noValidate
            >
              <div className="adjustments-box">
                <div className="discount-row">
                  <span className="adjust-label">Diskon</span>
                  <div className="discount-inputs">
                    <div className="discount-unit-toggle">
                      <button
                        type="button"
                        className={
                          discountType === 'percent'
                            ? 'unit-btn active'
                            : 'unit-btn'
                        }
                        onClick={() => setDiscountType('percent')}
                        disabled={submitting}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        className={
                          discountType === 'amount'
                            ? 'unit-btn active'
                            : 'unit-btn'
                        }
                        onClick={() => setDiscountType('amount')}
                        disabled={submitting}
                      >
                        Rp
                      </button>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Nominal diskon"
                      placeholder={discountType === 'percent' ? '0 %' : '0'}
                      value={discountInput}
                      onChange={(e) => handleDiscountChange(e.target.value)}
                      disabled={submitting || cart.length === 0}
                    />
                  </div>
                </div>

                <label className="tax-toggle-row">
                  <span>Pajak PB1 (10%)</span>
                  <input
                    type="checkbox"
                    checked={taxEnabled}
                    onChange={(e) => setTaxEnabled(e.target.checked)}
                    disabled={submitting || cart.length === 0}
                  />
                </label>
              </div>

              <div className="bill-breakdown">
                <div className="bill-line">
                  <span>Subtotal</span>
                  <span>{formatRupiah(subtotalAmount)}</span>
                </div>
                {discountAmount > 0 ? (
                  <div className="bill-line discount">
                    <span>Diskon</span>
                    <span>−{formatRupiah(discountAmount)}</span>
                  </div>
                ) : null}
                {taxEnabled ? (
                  <div className="bill-line">
                    <span>PB1 (10%)</span>
                    <span>{formatRupiah(taxAmount)}</span>
                  </div>
                ) : null}
                <div className="total-row">
                  <span>Total</span>
                  <strong key={grandTotal} className="total-pulse">
                    {formatRupiah(grandTotal)}
                  </strong>
                </div>
              </div>

              <div className="payment-methods" role="group" aria-label="Metode Pembayaran">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm.value}
                    type="button"
                    aria-pressed={paymentMethod === pm.value}
                    className={
                      paymentMethod === pm.value
                        ? 'pm-btn active'
                        : 'pm-btn'
                    }
                    onClick={() => {
                      setPaymentMethod(pm.value)
                      setCheckoutError('')
                    }}
                    disabled={submitting}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'cash' ? (
                <>
                  <div className="field">
                    <label htmlFor="cash-received">
                      Uang Diterima (Rp bulat)
                    </label>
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
                      disabled={submitting || grandTotal === 0}
                      onClick={() => {
                        setCashInput(String(grandTotal))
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
                        disabled={submitting || grandTotal === 0}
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
                </>
              ) : paymentMethod === 'qris' ? (
                <p className="pm-note">
                  Tekan tombol di bawah untuk menampilkan kode QRIS sebesar{' '}
                  <strong>{formatRupiah(grandTotal)}</strong>.
                </p>
              ) : (
                <p className="pm-note">
                  Pastikan pelanggan sudah transfer sebesar{' '}
                  <strong>{formatRupiah(grandTotal)}</strong> sebelum simpan.
                </p>
              )}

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
                {submitting
                  ? 'Menyimpan…'
                  : paymentMethod === 'qris'
                    ? 'Tampilkan QRIS'
                    : paymentMethod === 'transfer'
                      ? 'Konfirmasi & Simpan'
                      : 'Simpan'}
              </button>
            </form>
          </>
        )}
      </aside>

      {qrisModalOpen ? (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qris-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting && qrisStage === 'qr') {
              setQrisModalOpen(false)
            }
          }}
        >
          <div className="modal-card qris-modal">
            <div className="modal-head">
              <div>
                <h2 id="qris-modal-title" className="panel-title">
                  {qrisStage === 'success'
                    ? 'Pembayaran Diterima'
                    : paymentMethod === 'transfer'
                      ? 'Verifikasi Transfer'
                      : 'Pembayaran QRIS'}
                </h2>
                <p className="panel-subtitle">cofee&amp;chill</p>
              </div>
              {qrisStage === 'qr' ? (
                <button
                  type="button"
                  className="qty-btn"
                  aria-label="Tutup modal QRIS"
                  disabled={submitting}
                  onClick={() => setQrisModalOpen(false)}
                >
                  ×
                </button>
              ) : null}
            </div>

            {qrisStage === 'verifying' ? (
              <div className="qris-state-box" role="status">
                <div className="qris-verify-spinner" aria-hidden="true" />
                <p className="qris-state-title">Memverifikasi pembayaran...</p>
                <span className="panel-subtitle">
                  Menyimpan transaksi {formatRupiah(grandTotal)}
                </span>
              </div>
            ) : qrisStage === 'success' && pendingReceipt ? (
              <div className="qris-state-box qris-success-pop" role="status">
                <div className="qris-check-wrap" aria-hidden="true">
                  <span className="qris-pulse-ring" />
                  <span className="qris-check-circle">
                    <svg
                      className="qris-check-svg"
                      viewBox="0 0 24 24"
                      width="32"
                      height="32"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path className="qris-check-path" d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                </div>
                <p className="qris-state-title">
                  Pembayaran{' '}
                  {getPaymentMethodLabel(pendingReceipt.paymentMethod)} Berhasil!
                </p>
                <div className="qris-amount">
                  {formatRupiah(pendingReceipt.totalAmount)}
                </div>
                <span className="panel-subtitle">
                  Menyiapkan struk digital…
                </span>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => finishQrisToReceipt(pendingReceipt)}
                  >
                    Cetak / Lihat Struk
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="qris-body">
                  <DummyQrCode />
                  <div className="qris-amount">{formatRupiah(grandTotal)}</div>
                  <p className="panel-subtitle">
                    Minta pelanggan memindai kode QR di atas, lalu konfirmasi
                    setelah pembayaran berhasil.
                  </p>
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn-ghost"
                    disabled={submitting}
                    onClick={() => setQrisModalOpen(false)}
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={submitting}
                    onClick={handleQrisConfirm}
                  >
                    Konfirmasi Sudah Bayar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
