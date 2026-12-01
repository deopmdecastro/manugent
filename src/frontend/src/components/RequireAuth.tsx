import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

/**
 * Guarda de rotas da área de trabalho (/workspace).
 *
 * A sessão vive em sessionStorage (`manugent.user` / `manugent.token`) e é
 * partilhada com o dashboard legado (/app). Enquanto não houver sessão
 * redirecionamos para /login preservando o destino original.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="ws-loading" role="status" aria-live="polite">
        <div className="ws-loading-spinner" aria-hidden="true" />
        <span>A validar sessão…</span>
      </div>
    )
  }

  if (!user) {
    const redirect = `${location.pathname}${location.search}`
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />
  }

  return <>{children}</>
}

/** Hook simples de fetch com estado de erro/carregamento, usado pelas páginas
 *  da área de trabalho. Devolve também `reload` para os botões "atualizar". */
export function useApi<T>(path: string | null): {
  data: T | null
  error: string | null
  loading: boolean
  reload: () => void
} {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(!!path)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!path) { setLoading(false); return }
    let cancelled = false
    setLoading(true)
    setError(null)

    const token = (() => {
      try { return sessionStorage.getItem('manugent.token') } catch { return null }
    })()

    fetch(path, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then(async res => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.error || `Erro HTTP ${res.status}`)
        }
        return res.json()
      })
      .then(json => { if (!cancelled) setData(json as T) })
      .catch(err => { if (!cancelled) setError(err.message || 'Falha de rede') })
      .finally(() => { if (!cancelled) setLoading(false) })

    return () => { cancelled = true }
  }, [path, tick])

  return { data, error, loading, reload: () => setTick(t => t + 1) }
}
