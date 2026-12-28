import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

function NavIcon({ name }) {
  if (name === 'dashboard') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    )
  }
  if (name === 'pos') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
        <line x1="6" y1="2" x2="6" y2="4" />
        <line x1="10" y1="2" x2="10" y2="4" />
        <line x1="14" y1="2" x2="14" y2="4" />
      </svg>
    )
  }
  if (name === 'history') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15 14" />
      </svg>
    )
  }
  if (name === 'products') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    )
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

export default function Layout({ profile, session }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const role = profile?.role ?? 'kasir'
  const displayName = profile?.full_name || session?.user?.email || 'Pengguna'
  const navItems = [
    { to: '/pos', label: 'Kasir', icon: 'pos' },
    { to: '/history', label: 'Riwayat', icon: 'history' },
  ]

  if (role === 'admin') {
    navItems.push(
      { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { to: '/products', label: 'Produk', icon: 'products' }
    )
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <div
        className={
          mobileMenuOpen ? 'drawer-backdrop open' : 'drawer-backdrop'
        }
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={mobileMenuOpen ? 'icon-rail open' : 'icon-rail'}
        aria-label="Navigasi utama"
      >
        <div className="rail-brand" title="Cofee & Chill">
          <img
            src="/logo-monogram.jpg"
            alt="C&C"
            className="rail-logo-img"
          />
        </div>

        <div className="rail-links">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                isActive ? 'rail-item active' : 'rail-item'
              }
            >
              <NavIcon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>

        <button
          type="button"
          className="rail-item rail-logout"
          onClick={handleLogout}
        >
          <NavIcon name="logout" />
          <span>Keluar</span>
        </button>
      </aside>

      <div className="app-main-wrap">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn-ghost mobile-menu-btn"
              aria-label="Buka menu navigasi"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </button>
            <img
              src="/logo-monogram.jpg"
              alt="C&C"
              className="topbar-monogram-img"
            />
            <span className="brand-mark">Cofee &amp; Chill</span>
          </div>

          <div className="user-pill">
            <img
              src="/logo-monogram.jpg"
              alt="C&C"
              className="user-avatar-img"
            />
            <div className="user-meta">
              <span className="user-role">
                {role === 'admin' ? 'Admin' : 'Kasir'}
              </span>
              <strong className="user-name">{displayName}</strong>
            </div>
            <button
              type="button"
              className="btn-ghost mobile-logout"
              onClick={handleLogout}
            >
              Keluar
            </button>
          </div>
        </header>

        <main className="main-content">
          {!profile ? (
            <div className="error-box" role="alert">
              Profil peran belum ditemukan di tabel <code>profiles</code>. Hubungi Admin untuk menambahkan akun ini ke tabel <code>profiles</code>.
            </div>
          ) : (
            <div key={location.pathname} className="page-transition">
              <Outlet />
            </div>
          )}
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Navigasi seluler">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            <NavIcon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
