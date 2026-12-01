import { Link } from 'react-router-dom'
import { useLanguage } from '../../contexts/LanguageContext'

/**
 * Secção "Módulos" (#modules) — o navbar aponta para #modules desde sempre, mas
 * a secção não existia, pelo que o link não fazia nada. Aqui apresentamos o
 * fluxo de trabalho em 4 passos + os módulos que compõem a plataforma.
 */
const STEPS = [
  {
    n: '01',
    title: 'Registar o ativo',
    desc: 'Equipamento, localização, criticidade e QR/NFC para identificação no terreno.',
    icon: 'fas fa-qrcode',
  },
  {
    n: '02',
    title: 'Abrir a ordem de trabalho',
    desc: 'Corretiva, preventiva ou pedido do cliente — com checklist e peças associadas.',
    icon: 'fas fa-clipboard-list',
  },
  {
    n: '03',
    title: 'Executar com o agente IA',
    desc: 'Diagnóstico assistido, histórico do equipamento e passos recomendados no telemóvel.',
    icon: 'fas fa-robot',
  },
  {
    n: '04',
    title: 'Medir e melhorar',
    desc: 'MTBF, MTTR, OEE e custos atualizados a cada intervenção fechada.',
    icon: 'fas fa-chart-line',
  },
]

const MODULES = [
  { icon: 'fas fa-screwdriver-wrench', title: 'Ordens de Trabalho', desc: 'Ciclo completo, pausas com motivo e tracking de tempo.' },
  { icon: 'fas fa-gears', title: 'Equipamentos', desc: 'Ciclo de vida, criticidade e histórico por ativo.' },
  { icon: 'fas fa-calendar-check', title: 'Preventivo', desc: 'Planos, checklists e geração automática de OTs.' },
  { icon: 'fas fa-boxes-stacked', title: 'Stock & Compras', desc: 'Peças, armazéns e proposta de compra a partir do stock mínimo.' },
  { icon: 'fas fa-comments', title: 'Chat operacional', desc: 'Conversas por OT, obra, equipamento ou diretas.' },
  { icon: 'fas fa-folder-tree', title: 'Documentos', desc: 'Pastas por empresa/cliente com âmbito e permissões.' },
  { icon: 'fas fa-file-invoice-dollar', title: 'Orçamentos', desc: 'Propostas com itens, aprovação do cliente e faturação.' },
  { icon: 'fas fa-shield-halved', title: 'Auditorias & Conformidade', desc: 'Auditorias, achados e planos de ação com rasto.' },
]

export function ModulesSection() {
  const { t } = useLanguage()
  const copy = t.modules ?? {
    badge: 'Módulos',
    titleLine1: 'Do pedido ao indicador,',
    titleGradient: 'sem saltar de ferramenta',
    desc: 'Cada módulo funciona sozinho, mas juntos cobrem o ciclo completo de manutenção.',
    stepsTitle: 'Como funciona, em 4 passos',
    modulesTitle: 'Tudo incluído na plataforma',
    cta: 'Ver todas as funcionalidades',
  }

  return (
    <section id="modules" className="l-section l-modules">
      <div className="l-section-header l-reveal">
        <span className="l-section-badge">{copy.badge}</span>
        <h2 className="l-section-title">
          {copy.titleLine1}
          <br />
          <span className="l-hero-title-gradient">{copy.titleGradient}</span>
        </h2>
        <p className="l-section-desc">{copy.desc}</p>
      </div>

      <div className="l-steps l-reveal l-reveal-delay-1">
        {STEPS.map(step => (
          <div className="l-step" key={step.n}>
            <div className="l-step-head">
              <span className="l-step-n">{step.n}</span>
              <span className="l-step-icon"><i className={step.icon} /></span>
            </div>
            <h3>{step.title}</h3>
            <p>{step.desc}</p>
          </div>
        ))}
      </div>

      <h3 className="l-modules-subtitle l-reveal">{copy.modulesTitle}</h3>
      <div className="l-modules-grid l-reveal l-reveal-delay-1">
        {MODULES.map(m => (
          <div className="l-module" key={m.title}>
            <span className="l-module-icon"><i className={m.icon} /></span>
            <div>
              <strong>{m.title}</strong>
              <span>{m.desc}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="l-modules-cta l-reveal">
        <Link to="/funcionalidades" className="l-btn l-btn-ghost">
          {copy.cta} <span className="l-btn-arrow">→</span>
        </Link>
      </div>
    </section>
  )
}
