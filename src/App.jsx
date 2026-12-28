import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PosPage from './pages/PosPage.jsx'
import ProductsPage from './pages/ProductsPage.jsx'
import { supabase } from './lib/supabase.js'

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    let mounted = true

    async function loadProfile(userId) {
      if (!userId) {
        if (mounted) setProfile(null)
        return
      }

      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('id', userId)
        .maybeSingle()

      if (mounted) {
        setProfile(data ?? null)
      }
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      const currentSession = data.session ?? null
      setSession(currentSession)
      await loadProfile(currentSession?.user?.id)
      if (mounted) setAuthReady(true)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        if (!mounted) return
        setSession(nextSession ?? null)
        await loadProfile(nextSession?.user?.id)
        if (mounted) setAuthReady(true)
      }
    )

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  if (!authReady) {
    return (
      <div className="login-shell">
        <p className="login-subtitle">Memuat sesi...</p>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage session={session} />} />

        <Route
          element={
            session ? (
              <Layout profile={profile} session={session} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route path="/pos" element={<PosPage profile={profile} />} />
          <Route
            path="/history"
            element={<HistoryPage profile={profile} />}
          />
          <Route
            path="/dashboard"
            element={
              profile?.role === 'admin' ? (
                <DashboardPage />
              ) : (
                <Navigate to="/pos" replace />
              )
            }
          />
          <Route
            path="/products"
            element={
              profile?.role === 'admin' ? (
                <ProductsPage />
              ) : (
                <Navigate to="/pos" replace />
              )
            }
          />
        </Route>

        <Route
          path="*"
          element={<Navigate to={session ? '/pos' : '/login'} replace />}
        />
      </Routes>
    </BrowserRouter>
  )
}
