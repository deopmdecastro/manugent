import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../contexts/LanguageContext'

type ConsentValue = 'accepted' | 'rejected' | 'custom' | null

const STORAGE_KEY = 'manugent-cookie-consent'
/** Evento global para reabrir o banner (ex.: link no footer "Preferências de cookies") */
export const COOKIE_SETTINGS_EVENT = 'manugent:cookie-settings'

export interface CookiePreferences {
  essential: true
  analytics: boolean
  marketing: boolean
  updatedAt: string | null
}

function readConsent(): { decision: ConsentValue; prefs: CookiePreferences } {
  const fallback: CookiePreferences = {
    essential: true,
    analytics: false,
    marketing: false,
    updatedAt: null,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { decision: null, prefs: fallback }
    // Compatibilidade com o formato antigo (string simples "accepted"/"rejected")
    if (raw === 'accepted' || raw === '"accepted"') {
      return { decision: 'accepted', prefs: { ...fallback, analytics: true, marketing: true, updatedAt: null } }
    }
    if (raw === 'rejected' || raw === '"rejected"') {
      return { decision: 'rejected', prefs: fallback }
    }
    const parsed = JSON.parse(raw) as { decision?: ConsentValue; prefs?: Partial<CookiePreferences> }
    return {
      decision: parsed.decision ?? null,
      prefs: { ...fallback, ...(parsed.prefs || {}) },
    }
  } catch {
    return { decision: null, prefs: fallback }
  }
}

export function CookieConsent() {
  const { t } = useLanguage()
  const [decision, setDecision] = useState<ConsentValue>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const [mounted, setMounted] = useState(false)
  const bannerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const { decision: storedDecision, prefs } = readConsent()
    setDecision(storedDecision)
    setAnalytics(prefs.analytics)
    setMarketing(prefs.marketing)
    setMounted(true)

    // Permite reabrir o banner a partir do footer / política de cookies
    const reopen = () => {
      const current = readConsent()
      setAnalytics(current.prefs.analytics)
      setMarketing(current.prefs.marketing)
      setShowDetails(true)
      setDecision(null)
    }
    window.addEventListener(COOKIE_SETTINGS_EVENT, reopen)
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, reopen)
  }, [])

  const persist = (value: Exclude<ConsentValue, null>, prefs: Omit<CookiePreferences, 'essential' | 'updatedAt'>) => {
    const payload: CookiePreferences = {
      essential: true,
      ...prefs,
      updatedAt: new Date().toISOString(),
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ decision: value, prefs: payload }))
    } catch {
      /* localStorage indisponível (modo privado) — segue sem persistir */
    }
    setDecision(value)
    setShowDetails(false)
  }

  // Mede a altura do banner e publica-a em --cookie-banner-offset, para que o
  // botão flutuante de suporte suba e não fique inacessível por baixo.
  useEffect(() => {
    const visible = mounted && !decision
    const root = document.documentElement
    if (!visible) {
      root.style.setProperty('--cookie-banner-offset', '0px')
      return
    }
    const el = bannerRef.current
    if (!el) return
    const apply = () => root.style.setProperty('--cookie-banner-offset', `${el.offsetHeight + 24}px`)
    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(el)
    return () => {
      observer.disconnect()
      root.style.setProperty('--cookie-banner-offset', '0px')
    }
  }, [mounted, decision, showDetails])

  if (!mounted || decision) return null

  return (
    <div className="cookie-banner" role="dialog" aria-live="polite" aria-label={t.cookies.title} ref={bannerRef}>
      <div className="cookie-banner-inner">
        <div className="cookie-banner-head">
          <span className="cookie-banner-icon" aria-hidden="true">
            <i className="fas fa-cookie-bite" />
          </span>
          <div className="cookie-banner-copy">
            <strong>{t.cookies.title}</strong>
            <p>
              {t.cookies.message}{' '}
              <Link to="/cookies" className="cookie-banner-link">
                {t.cookies.policyLinkText}
              </Link>
            </p>
          </div>
          <button
            type="button"
            className="cookie-banner-close"
            aria-label={t.cookies.close ?? 'Fechar'}
            onClick={() => persist('rejected', { analytics: false, marketing: false })}
          >
            <i className="fas fa-xmark" />
          </button>
        </div>

        {showDetails && (
          <div className="cookie-banner-details">
            <label className="cookie-toggle is-locked">
              <input type="checkbox" checked disabled />
              <span>
                <strong>{t.cookies.essential ?? 'Essenciais'}</strong>
                <small>{t.cookies.essentialDesc ?? 'Necessários para o funcionamento do site e da sessão.'}</small>
              </span>
            </label>
            <label className="cookie-toggle">
              <input type="checkbox" checked={analytics} onChange={e => setAnalytics(e.target.checked)} />
              <span>
                <strong>{t.cookies.analytics ?? 'Analíticos'}</strong>
                <small>{t.cookies.analyticsDesc ?? 'Ajudam-nos a perceber como o site é usado (dados agregados).'}</small>
              </span>
            </label>
            <label className="cookie-toggle">
              <input type="checkbox" checked={marketing} onChange={e => setMarketing(e.target.checked)} />
              <span>
                <strong>{t.cookies.marketing ?? 'Marketing'}</strong>
                <small>{t.cookies.marketingDesc ?? 'Permitem conteúdo e comunicações mais relevantes.'}</small>
              </span>
            </label>
          </div>
        )}

        <div className="cookie-banner-actions">
          <button
            type="button"
            className="cookie-btn cookie-btn-ghost"
            onClick={() => setShowDetails(v => !v)}
          >
            {showDetails ? (t.cookies.hideSettings ?? 'Ocultar opções') : (t.cookies.settings ?? 'Personalizar')}
          </button>
          <button
            type="button"
            className="cookie-btn cookie-btn-ghost"
            onClick={() => persist('rejected', { analytics: false, marketing: false })}
          >
            {t.cookies.reject}
          </button>
          {showDetails ? (
            <button
              type="button"
              className="cookie-btn cookie-btn-primary"
              onClick={() => persist('custom', { analytics, marketing })}
            >
              {t.cookies.save ?? 'Guardar preferências'}
            </button>
          ) : (
            <button
              type="button"
              className="cookie-btn cookie-btn-primary"
              onClick={() => persist('accepted', { analytics: true, marketing: true })}
            >
              {t.cookies.accept}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
