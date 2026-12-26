import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

export default function Layout({ profile, session }) {
  const navigate = useNavigate()
  const role = profile?.role ?? 'kasir'
  const displayName = profile?.full_name || session?.user?.email || 'Pengguna'

  const navItems = [
    { to: '/pos', label: 'Kasir' },
    { to: '/history', label: 'Riwayat Hari Ini' },
  ]

  if (role === 'admin') {
    navItems.push({ to: '/products', label: 'Produk & Stok' })
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <span className="brand-mark">cofee&amp;chill</span>

        <div className="topbar-actions">
          <span className="role-select">
            {displayName} ({role === 'admin' ? 'Admin' : 'Kasir'})
          </span>

          <button type="button" className="btn-ghost" onClick={handleLogout}>
            Keluar
          </button>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar" aria-label="Navigasi utama">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              {item.label}
            </NavLink>
          ))}
        </aside>

        <main className="main-content">
          {!profile ? (
            <div className="error-box" role="alert">
              Profil peran belum ditemukan di tabel <code>profiles</code>. Hubungi Admin untuk menambahkan akun ini ke tabel <code>profiles</code>.
            </div>
          ) : (
            <Outlet />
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
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
