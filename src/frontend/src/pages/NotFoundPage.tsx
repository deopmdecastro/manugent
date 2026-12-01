import { Link, useLocation } from 'react-router-dom'
import { Navbar } from '../components/landing/Navbar'
import { Footer } from '../components/landing/Footer'
import { useTheme } from '../contexts/ThemeContext'
import { useLanguage } from '../contexts/LanguageContext'

const LINKS = [
  { label: 'Funcionalidades', href: '/funcionalidades', icon: 'fas fa-layer-group' },
  { label: 'Agente IA', href: '/ia', icon: 'fas fa-robot' },
  { label: 'Preços', href: '/precos', icon: 'fas fa-tag' },
  { label: 'Documentação', href: '/documentacao', icon: 'fas fa-book' },
  { label: 'Central de ajuda', href: '/central-de-ajuda', icon: 'fas fa-circle-question' },
  { label: 'Contacto', href: '/contacto', icon: 'fas fa-envelope' },
]

export function NotFoundPage() {
  const { theme } = useTheme()
  const { t } = useLanguage()
  const location = useLocation()

  return (
    <div className="l-page static-page" data-theme={theme}>
      <div className="l-noise" aria-hidden="true" />
      <Navbar />

      <main className="not-found">
        <div className="not-found-card">
          <span className="badge badge-primary">Erro 404</span>
          <h1 className="not-found-code">404</h1>
          <h2 className="not-found-title">Esta página não existe</h2>
          <p className="not-found-desc">
            Não encontrámos <code>{location.pathname}</code>. Pode ter mudado de sítio ou o link
            estar incompleto — mas não ficaste sem saída:
          </p>

          <div className="not-found-actions">
            <Link to="/" className="l-btn l-btn-primary l-btn-lg">
              <i className="fas fa-house" /> Voltar ao início
            </Link>
            <Link to="/contacto" className="l-btn l-btn-ghost">
              Reportar um problema
            </Link>
          </div>

          <div className="not-found-links">
            {LINKS.map(link => (
              <Link key={link.href} to={link.href} className="not-found-link">
                <i className={link.icon} />
                {link.label}
              </Link>
            ))}
          </div>

          <p className="not-found-hint">
            {t.footer?.copyright ? `Precisas de ajuda? A equipa ManuGent responde em horário útil.` : ''}
          </p>
        </div>
      </main>

      <Footer />
    </div>
  )
}
