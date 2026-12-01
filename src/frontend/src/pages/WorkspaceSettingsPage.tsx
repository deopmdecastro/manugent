import { WorkspaceShell } from '../components/WorkspaceShell'
import { useAuth, type Permission } from '../hooks/useAuth'

/**
 * Definições (versão React).
 *
 * Fase de leitura: identidade da conta, equipa e permissões efetivas do perfil
 * (as mesmas que o hook useAuth usa para esconder/bloquear ações, para que a
 * interface e o controlo de acesso não divirjam).
 *
 * A edição de nome, password e notificações continua no dashboard legado —
 * o backend ainda não expõe o endpoint de escrita equivalente.
 */

const ROLE_LABELS: Record<string, string> = {
  superadmin: 'Superadmin',
  admin: 'Administrador',
  gestor: 'Gestor',
  supervisor: 'Supervisor',
  tecnico: 'Técnico',
  engenheiro: 'Engenheiro',
  financeiro: 'Financeiro',
  cliente: 'Cliente',
}

const CAPABILITIES: { permission: Permission; label: string }[] = [
  { permission: 'dashboard:view', label: 'Ver dashboard e indicadores' },
  { permission: 'ots:view', label: 'Consultar ordens de trabalho' },
  { permission: 'ots:create', label: 'Criar ordens de trabalho' },
  { permission: 'ots:edit', label: 'Editar ordens de trabalho' },
  { permission: 'equipment:edit', label: 'Gerir equipamentos' },
  { permission: 'clients:edit', label: 'Gerir clientes' },
  { permission: 'technicians:view', label: 'Ver técnicos e equipas' },
  { permission: 'calendar:view', label: 'Consultar calendário' },
  { permission: 'files:view', label: 'Aceder a ficheiros' },
  { permission: 'reports:view', label: 'Consultar relatórios' },
  { permission: 'quotes:approve', label: 'Aprovar orçamentos' },
  { permission: 'ai:use', label: 'Usar o Assistente IA' },
  { permission: 'settings:edit', label: 'Alterar definições da empresa' },
  { permission: 'time:track', label: 'Registar horas' },
]

export function WorkspaceSettingsPage() {
  const { user, hasPermission } = useAuth()
  const role = (user?.role || '').toLowerCase()
  const initials = (user?.name || user?.email || 'U').trim().charAt(0).toUpperCase()
  const granted = CAPABILITIES.filter(c => hasPermission(c.permission)).length

  return (
    <WorkspaceShell
      title="Definições"
      description="Identidade da conta e o que o teu perfil pode fazer."
    >
      <div className="ws-settings">
        <section className="ws-card">
          <div className="ws-card-head">
            <div>
              <h2>Conta</h2>
              <p>Dados de identificação da sessão atual.</p>
            </div>
          </div>

          <div className="ws-profile">
            <span className="ws-avatar ws-avatar--lg" aria-hidden="true">{initials}</span>
            <dl className="ws-item-meta ws-item-meta--wide">
              <div>
                <dt>Nome</dt>
                <dd>{user?.name || '—'}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user?.email || '—'}</dd>
              </div>
              <div>
                <dt>Perfil</dt>
                <dd>{ROLE_LABELS[role] || role || '—'}</dd>
              </div>
              <div>
                <dt>Equipa</dt>
                <dd>{user?.teamName || '—'}</dd>
              </div>
            </dl>
          </div>

          <p className="ws-note">
            <i className="fas fa-circle-info" aria-hidden="true" />
            <span>
              Alterar nome, palavra-passe e preferências de notificação continua em{' '}
              <a href="/app/?page=settings">Definições (versão completa)</a>.
            </span>
          </p>
        </section>

        <section className="ws-card">
          <div className="ws-card-head">
            <div>
              <h2>Permissões</h2>
              <p>{granted} de {CAPABILITIES.length} capacidades disponíveis para o teu perfil.</p>
            </div>
          </div>

          <ul className="ws-perms">
            {CAPABILITIES.map(item => {
              const allowed = hasPermission(item.permission)
              return (
                <li key={item.permission} className={allowed ? 'is-allowed' : 'is-denied'}>
                  <i className={`fas ${allowed ? 'fa-circle-check' : 'fa-circle-xmark'}`} aria-hidden="true" />
                  <span>{item.label}</span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </WorkspaceShell>
  )
}
