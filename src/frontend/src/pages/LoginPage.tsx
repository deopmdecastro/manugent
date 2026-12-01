import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const ROLES = [
  { key: 'superadmin', label: 'superadmin', email: 'superadmin@manugent.pt', icon: 'fa-crown' },
  { key: 'admin', label: 'admin', email: 'admin@manugent.pt', icon: 'fa-user-shield' },
  { key: 'gestor', label: 'gestor', email: 'gestor@manugent.pt', icon: 'fa-user-tie' },
  { key: 'tecnico', label: 'técnico', email: 'tecnico@manugent.pt', icon: 'fa-hard-hat' },
  { key: 'cliente', label: 'cliente', email: 'cliente@demo.pt', icon: 'fa-building' },
] as const

const FEATURES = [
  {
    icon: 'fa-chart-line',
    title: 'Dashboards inteligentes',
    desc: 'Dados em tempo real para decisões assertivas',
  },
  {
    icon: 'fa-boxes-stacked',
    title: 'Gestão de ativos',
    desc: 'Controlo completo do ciclo de vida dos equipamentos',
  },
  {
    icon: 'fa-shield-halved',
    title: 'Segurança e confiabilidade',
    desc: 'Autenticação real, dados protegidos e acesso controlado',
  },
]

export function LoginPage() {
  const { login, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [lightPreview, setLightPreview] = useState(false)
  // Destino pós-login: `?redirect=` (definido pelo guard da área de trabalho)
  // tem prioridade sobre a rota por omissão de cada perfil.
  const redirectParam = (() => {
    try {
      const value = new URLSearchParams(window.location.search).get('redirect')
      return value && value.startsWith('/') && !value.startsWith('//') ? value : null
    } catch { return null }
  })()
  const [redirectTo, setRedirectTo] = useState(redirectParam || '/workspace')
  // Perfil de demonstração selecionado (o pill "superadmin"/"admin" nunca
  // destacava porque o estado era derivado do email e esses emails não
  // coincidiam com as contas reais da BD).
  const [selectedRole, setSelectedRole] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password.trim()) {
      setError('Preenche todos os campos.')
      return
    }
    try {
      const user = await login(email, password)
      const role = user?.role
      if (redirectParam) window.location.href = redirectParam
      else if (role === 'superadmin') window.location.href = '/superadmin'
      else if (role === 'admin') window.location.href = '/admin-empresa'
      else window.location.href = redirectTo
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao iniciar sessão. Tenta novamente.')
    }
  }

  // Mantém o pill ativo sincronizado também quando o utilizador escreve o email
  const matchedRole = ROLES.find(r => r.email === email.trim().toLowerCase())?.key
  const activeRole = selectedRole ?? matchedRole

  return (
    <div className="auth-page" data-theme={lightPreview ? 'light' : 'dark'}>
      {/* Ambient background layer: noise + slow-drifting particles (matching landing page) */}
      <div className="auth-noise" aria-hidden="true" />
      <div className="auth-particles" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, i) => (
          <span key={i} className={`auth-particle auth-particle-${(i % 4) + 1}`} />
        ))}
      </div>

      <header className="auth-topbar">
        <Link to="/landing" className="auth-brand">
          <img src="/app/assets/ManuGent_logo.png" alt="ManuGent" className="auth-brand-logo" />
        </Link>
        <div className="auth-topbar-actions">
          <button
            type="button"
            className="auth-icon-btn"
            onClick={() => setLightPreview(v => !v)}
            aria-label={lightPreview ? 'Ativar tema escuro' : 'Pré-visualizar tema claro'}
            title={lightPreview ? 'Tema escuro' : 'Tema claro'}
          >
            <i className={`fas ${lightPreview ? 'fa-moon' : 'fa-sun'}`} />
          </button>
          <span className="auth-lang-chip" title="Mais idiomas brevemente">
            <i className="fas fa-globe" /> Português
          </span>
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-pitch">
          <span className="badge badge-primary auth-eyebrow">
            <i className="fas fa-wand-magic-sparkles" /> Gestão inteligente
          </span>
          <h1 className="auth-headline">
            Simplifique.<br />
            Otimize.<br />
            <span className="auth-headline-accent">Transforme.</span>
          </h1>
          <p className="auth-subhead">
            O ManuGent ajuda a tua equipa a gerir manutenção, ativos e ordens de serviço
            de forma eficiente e inteligente.
          </p>

          <ul className="auth-feature-list">
            {FEATURES.map(f => (
              <li key={f.title} className="auth-feature">
                <span className="auth-feature-icon"><i className={`fas ${f.icon}`} /></span>
                <span>
                  <strong>{f.title}</strong>
                  <small>{f.desc}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="auth-card-wrap">
          <div className="auth-card">
            <div className="auth-card-avatar">
              <img src="/app/assets/icon_manugent_white.png" alt="ManuGent" />
            </div>
            <h2 className="auth-card-title">Bem-vindo de volta!</h2>
            <p className="auth-card-subtitle">Acede à tua conta para continuar</p>

            <div className="auth-role-pills" role="tablist" aria-label="Escolher perfil de demonstração">
              {ROLES.map(r => (
                <button
                  key={r.key}
                  type="button"
                  role="tab"
                  aria-selected={activeRole === r.key}
                  className={`auth-role-pill ${activeRole === r.key ? 'is-active' : ''}`}
                  onClick={() => {
                    setSelectedRole(r.key)
                    setError('')
                    setEmail(r.email)
                    setPassword('Demo@2026')
                    setRedirectTo(r.key === 'superadmin' ? '/superadmin' : r.key === 'admin' ? '/admin-empresa' : '/app/')
                  }}
                >
                  <i className={`fas ${r.icon}`} /> {r.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="auth-field">
                <label htmlFor="email">Email</label>
                <div className="auth-input-group">
                  <i className="fas fa-envelope" />
                  <input
                    id="email"
                    type="email"
                    placeholder="admin@manugent.pt"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    autoComplete="username"
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="password">Password</label>
                <div className="auth-input-group">
                  <i className="fas fa-lock" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="auth-input-adornment"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'Esconder password' : 'Mostrar password'}
                  >
                    <i className={`fas fa-${showPassword ? 'eye-slash' : 'eye'}`} />
                  </button>
                </div>
              </div>

              {error && (
                <div className="auth-error" role="alert">
                  <i className="fas fa-circle-exclamation" /> {error}
                </div>
              )}

              <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
                {loading
                  ? <><i className="fas fa-spinner fa-spin" /> A entrar...</>
                  : <><i className="fas fa-right-to-bracket" /> Entrar</>}
              </button>
            </form>

            <div className="auth-divider"><span>ou</span></div>

            <div className="auth-card-links">
              <Link to="/esqueci-password"><i className="fas fa-lock" /> Esqueci a password</Link>
              <p>Não tens uma conta? <Link to="/contactar-administrador">Contacta o administrador.</Link></p>
            </div>
          </div>
        </section>
      </main>

      <footer className="auth-footer">
        <span className="auth-version-badge"><i className="fas fa-circle" /> v2.0.0</span>
        <p>© {new Date().getFullYear()} ManuGent. Todos os direitos reservados.</p>
        <span className="auth-secure-badge"><i className="fas fa-circle-check" /> Seguro e protegido</span>
      </footer>
    </div>
  )
}
