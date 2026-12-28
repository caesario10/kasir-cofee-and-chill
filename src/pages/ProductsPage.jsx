import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { formatRupiah, getCategoryLabel } from '../lib/format.js'

const INITIAL_FORM = {
  name: '',
  category: 'coffee',
  price: '',
  stock: '',
}

function parseNonNegativeInt(rawValue) {
  const trimmed = String(rawValue).trim()
  if (!/^\d+$/.test(trimmed)) return null
  const parsed = Number.parseInt(trimmed, 10)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null
}

export default function ProductsPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')

  const [statusFilter, setStatusFilter] = useState('active')
  const [form, setForm] = useState(INITIAL_FORM)
  const [editingId, setEditingId] = useState(null)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [confirmTarget, setConfirmTarget] = useState(null)
  const [actionBusyId, setActionBusyId] = useState(null)

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setFetchError('')

    const { data, error } = await supabase
      .from('products')
      .select('id, name, category, price, stock, is_active, updated_at')
      .order('is_active', { ascending: false })
      .order('name', { ascending: true })

    if (error) {
      setFetchError(`Gagal memuat daftar produk: ${error.message}`)
      setProducts([])
    } else {
      setProducts(data ?? [])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  const filteredProducts = useMemo(() => {
    if (statusFilter === 'active') {
      return products.filter((item) => item.is_active)
    }
    if (statusFilter === 'inactive') {
      return products.filter((item) => !item.is_active)
    }
    return products
  }, [products, statusFilter])

  function startEdit(product) {
    setEditingId(product.id)
    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      stock: String(product.stock),
    })
    setFormError('')
  }

  function resetForm() {
    setEditingId(null)
    setForm(INITIAL_FORM)
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const trimmedName = form.name.trim()
    if (!trimmedName) {
      setFormError('Nama produk wajib diisi.')
      return
    }

    const parsedPrice = parseNonNegativeInt(form.price)
    if (parsedPrice === null) {
      setFormError('Harga harus berupa angka Rupiah bulat (>= 0).')
      return
    }

    const parsedStock = parseNonNegativeInt(form.stock)
    if (parsedStock === null) {
      setFormError('Stok harus berupa angka bulat (>= 0).')
      return
    }

    setFormError('')
    setSaving(true)

    const payload = {
      name: trimmedName,
      category: form.category,
      price: parsedPrice,
      stock: parsedStock,
      updated_at: new Date().toISOString(),
    }

    const { error } = editingId
      ? await supabase.from('products').update(payload).eq('id', editingId)
      : await supabase
          .from('products')
          .insert({ ...payload, is_active: true })

    setSaving(false)

    if (error) {
      setFormError(`Gagal menyimpan produk: ${error.message}`)
      return
    }

    resetForm()
    await loadProducts()
  }

  async function handleToggleActive(product, nextActive) {
    setActionBusyId(product.id)
    setFetchError('')

    const { error } = await supabase
      .from('products')
      .update({
        is_active: nextActive,
        updated_at: new Date().toISOString(),
      })
      .eq('id', product.id)

    setActionBusyId(null)
    setConfirmTarget(null)

    if (error) {
      setFetchError(`Gagal memperbarui status produk: ${error.message}`)
      return
    }

    if (editingId === product.id && !nextActive) {
      resetForm()
    }

    await loadProducts()
  }

  return (
    <div className="products-layout">
      <section className="panel" aria-labelledby="product-form-heading">
        <div className="panel-header">
          <div>
            <h1 id="product-form-heading" className="panel-title">
              {editingId ? 'Ubah Produk' : 'Tambah Produk'}
            </h1>
            <p className="panel-subtitle">
              Harga disimpan dalam Rupiah bulat. Produk tidak dihapus permanen.
            </p>
          </div>
          {editingId ? (
            <button
              type="button"
              className="btn-ghost"
              onClick={resetForm}
              disabled={saving}
            >
              Batal Ubah
            </button>
          ) : null}
        </div>

        <form className="product-form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="product-name">Nama Produk</label>
            <input
              id="product-name"
              type="text"
              placeholder="Contoh: Kopi Susu Gula Aren"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              disabled={saving}
            />
          </div>

          <div className="form-row-3">
            <div className="field">
              <label htmlFor="product-category">Kategori</label>
              <select
                id="product-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                disabled={saving}
              >
                <option value="coffee">Coffee</option>
                <option value="dessert">Dessert</option>
                <option value="other">Lainnya</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="product-price">Harga (Rp bulat)</label>
              <input
                id="product-price"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                placeholder="18000"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                disabled={saving}
              />
            </div>

            <div className="field">
              <label htmlFor="product-stock">Stok</label>
              <input
                id="product-stock"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                placeholder="20"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                disabled={saving}
              />
            </div>
          </div>

          {formError ? (
            <div className="error-box" role="alert">
              {formError}
            </div>
          ) : null}

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving
                ? 'Menyimpan...'
                : editingId
                  ? 'Simpan Perubahan'
                  : 'Tambah Produk'}
            </button>
          </div>
        </form>
      </section>

      <section className="panel" aria-labelledby="product-list-heading">
        <div className="panel-header">
          <div>
            <h2 id="product-list-heading" className="panel-title">
              Daftar Produk
            </h2>
            <p className="panel-subtitle">
              Total {filteredProducts.length} produk ditampilkan.
            </p>
          </div>

          <div className="filter-tabs" role="tablist" aria-label="Filter status produk">
            {[
              { key: 'active', label: 'Aktif' },
              { key: 'inactive', label: 'Nonaktif' },
              { key: 'all', label: 'Semua' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.key}
                className={
                  statusFilter === tab.key
                    ? 'filter-tab active'
                    : 'filter-tab'
                }
                onClick={() => setStatusFilter(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {fetchError ? (
          <div className="error-box" role="alert">
            {fetchError}
          </div>
        ) : null}

        {loading ? (
          <p className="state-message">Memuat...</p>
        ) : filteredProducts.length === 0 ? (
          <p className="state-message">Belum ada produk</p>
        ) : (
          <div className="product-list">
            {filteredProducts.map((product) => {
              const isBusy = actionBusyId === product.id
              return (
                <article key={product.id} className="product-row">
                  <div className="product-main">
                    <div className="product-title-line">
                      <span className="product-name">{product.name}</span>
                      <span
                        className={
                          product.is_active
                            ? 'status-badge active'
                            : 'status-badge inactive'
                        }
                      >
                        {product.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                      {product.is_active && product.stock <= 5 ? (
                        <span
                          className={
                            product.stock === 0
                              ? 'stock-alert-badge critical'
                              : 'stock-alert-badge warning'
                          }
                        >
                          {product.stock === 0
                            ? 'Stok Habis'
                            : `Stok Menipis (${product.stock})`}
                        </span>
                      ) : null}
                    </div>
                    <div className="product-meta">
                      <span>{getCategoryLabel(product.category)}</span>
                      <span className="product-price">
                        {formatRupiah(product.price)}
                      </span>
                      <span
                        className={
                          product.stock === 0 ? 'stock-empty' : 'stock-ok'
                        }
                      >
                        {product.stock === 0
                          ? 'Stok Habis (0)'
                          : `Stok: ${product.stock}`}
                      </span>
                    </div>
                  </div>

                  <div className="product-actions">
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => startEdit(product)}
                      disabled={isBusy}
                    >
                      Ubah
                    </button>
                    {product.is_active ? (
                      <button
                        type="button"
                        className="btn-danger-outline"
                        onClick={() => setConfirmTarget(product)}
                        disabled={isBusy}
                      >
                        Nonaktifkan
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => handleToggleActive(product, true)}
                        disabled={isBusy}
                      >
                        Aktifkan
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {confirmTarget ? (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-deactivate-title"
        >
          <div className="modal-card">
            <h2 id="confirm-deactivate-title" className="panel-title">
              Nonaktifkan Produk?
            </h2>
            <p className="modal-body">
              Produk <strong>{confirmTarget.name}</strong> tidak akan tampil di
              Layar Kasir, tetapi riwayat transaksi lama tetap aman.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setConfirmTarget(null)}
                disabled={actionBusyId === confirmTarget.id}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => handleToggleActive(confirmTarget, false)}
                disabled={actionBusyId === confirmTarget.id}
              >
                {actionBusyId === confirmTarget.id
                  ? 'Memproses...'
                  : 'Ya, Nonaktifkan'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
