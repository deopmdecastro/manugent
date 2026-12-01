import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Repõe o scroll no topo a cada mudança de rota.
 * Sem isto, ao navegar de uma página longa (ex.: /precos) para outra curta
 * (ex.: /login) o utilizador aterrava a meio da página.
 */
export function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      // Deixa o browser tratar de anchors (#features, #pricing…)
      const el = document.querySelector(hash)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname, hash])

  return null
}
