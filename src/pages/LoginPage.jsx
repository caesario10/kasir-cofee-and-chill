import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

export default function LoginPage({ session }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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
    <div className="login-shell">
      <section className="login-card" aria-labelledby="login-heading">
        <div className="login-header">
          <span className="brand-mark">cofee&amp;chill</span>
          <h1 id="login-heading" className="login-title">
            Masuk ke POS
          </h1>
          <p className="login-subtitle">
            Gunakan akun Kasir atau Admin toko.
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="email">Email</label>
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

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          {error ? (
            <div className="error-box" role="alert">
              {error}
            </div>
          ) : null}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Sedang masuk...' : 'Masuk'}
          </button>
        </form>
      </section>
    </div>
  )
}
