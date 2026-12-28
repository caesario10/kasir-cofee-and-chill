import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

const REMEMBER_EMAIL_KEY = 'cofee_chill_remembered_email'

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    )
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export default function LoginPage({ session }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_EMAIL_KEY)
      if (saved) {
        setEmail(saved)
        setRememberMe(true)
      }
    } catch {
      // Abaikan jika storage tidak tersedia
    }
  }, [])

  if (session) {
    return <Navigate to="/pos" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('Masukkan email dan password terlebih dahulu.')
      return
    }

    setError('')
    setLoading(true)

    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, trimmedEmail)
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY)
      }
    } catch {
      // Abaikan error storage
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    })

    setLoading(false)

    if (signInError) {
      setError('Email atau password salah, atau akun belum aktif.')
    }
  }

  return (
    <div className="login-split-shell">
      <section className="login-brand-panel" aria-label="Branding Cofee & Chill">
        <div className="login-brand-center">
          <img
            src="/logo-utama.jpg"
            alt="Cofee & Chill"
            className="login-brand-logo anim-enter anim-d1"
          />
          <h2 className="login-brand-title anim-enter anim-d2">
            Sistem POS &amp; Manajemen Kafe
          </h2>
          <p className="login-brand-desc anim-enter anim-d3">
            Kelola transaksi, pesanan, menu, dan laporan operasional dalam satu
            dashboard terintegrasi.
          </p>
        </div>

        <div className="login-version-badge anim-enter anim-d4">
          Version 2.0 • Kasir &amp; Admin
        </div>

        <svg
          className="login-brand-lineart"
          viewBox="0 0 600 180"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="24" y="88" width="84" height="72" rx="8" />
          <path d="M40 88V72h52v16" />
          <circle cx="66" cy="124" r="14" />
          <path d="M138 160V94h54l-6 66z" />
          <path d="M132 94h66l-4-14h-58z" />
          <path d="M232 108h48a14 14 0 0 1 0 28h-6v10a18 18 0 0 1-18 18h-10a18 18 0 0 1-18-18v-38z" />
          <path d="M244 86c0-8 8-10 8-18M260 86c0-8 8-10 8-18" />
          <path d="M326 160v-44l-14-26h56l-14 26v44z" />
          <path d="M320 90l8-20h24l8 20" />
          <rect x="404" y="96" width="168" height="64" rx="6" />
          <path d="M424 96v-24h36v24M488 96a26 26 0 0 1 52 0" />
          <path d="M514 66v4" />
          <circle cx="210" cy="48" r="7" />
          <circle cx="388" cy="54" r="6" />
        </svg>
      </section>

      <section className="login-form-panel" aria-labelledby="login-heading">
        <div className="login-form-box">
          <div className="login-form-header">
            <div className="login-monogram-squircle anim-enter anim-d1" aria-hidden="true">
              <span className="mono-c">C</span>
              <span className="mono-amp">&amp;</span>
              <span className="mono-c">C</span>
            </div>
            <h1 id="login-heading" className="login-title anim-enter anim-d2">
              Masuk ke POS
            </h1>
            <p className="login-subtitle anim-enter anim-d3">
              Gunakan akun Kasir atau Admin toko untuk memulai shift.
            </p>
          </div>

          <form className="login-form anim-enter anim-d4" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="email">Email</label>
              <div className="input-icon-wrap">
                <span className="input-leading-icon">
                  <MailIcon />
                </span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="kasir@cofeeandchill.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="input-icon-wrap">
                <span className="input-leading-icon">
                  <LockIcon />
                </span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={loading}
                  aria-label={
                    showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                  }
                >
                  <EyeIcon visible={showPassword} />
                  <span>{showPassword ? 'Sembunyikan' : 'Tampilkan'}</span>
                </button>
              </div>
            </div>

            <div className="remember-forgot-row">
              <label className="remember-row">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={loading}
                />
                <span>Ingat Saya</span>
              </label>

              <button
                type="button"
                className="forgot-link-btn"
                onClick={() => setForgotOpen(true)}
                disabled={loading}
              >
                Lupa Password?
              </button>
            </div>

            {error ? (
              <div className="error-box" role="alert">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              className="btn-login-submit"
              disabled={loading}
            >
              {loading ? (
                <span className="btn-loading-wrap">
                  <span className="btn-spinner" aria-hidden="true" />
                  <span>Sedang masuk...</span>
                </span>
              ) : (
                'Masuk'
              )}
            </button>
          </form>

          <p className="login-help-note anim-enter anim-d5">
            Butuh bantuan login? Hubungi Admin Toko.
          </p>
        </div>
      </section>

      {forgotOpen ? (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setForgotOpen(false)
          }}
        >
          <div className="modal-card">
            <div className="modal-head">
              <h2 id="forgot-modal-title" className="panel-title">
                Lupa Password?
              </h2>
              <button
                type="button"
                className="qty-btn"
                aria-label="Tutup bantuan password"
                onClick={() => setForgotOpen(false)}
              >
                ×
              </button>
            </div>
            <p className="modal-body">
              Untuk reset password akun Kasir atau Admin, silakan hubungi{' '}
              <strong>Admin Toko</strong> agar password diperbarui melalui
              Supabase Auth.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => setForgotOpen(false)}
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
