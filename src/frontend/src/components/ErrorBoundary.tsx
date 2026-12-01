import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  message: string
}

/**
 * Error boundary global da SPA.
 * Antes, qualquer exceção num componente deixava o ecrã em branco sem
 * explicação. Agora mostra um cartão com a opção de recarregar ou voltar ao
 * início, e registra o erro na consola para diagnóstico.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message ?? 'Erro inesperado' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ManuGent UI Error]', error, info.componentStack)
  }

  private handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="error-boundary">
        <div className="error-boundary-card" role="alert">
          <div className="error-boundary-icon" aria-hidden="true">
            <i className="fas fa-triangle-exclamation" />
          </div>
          <h1>Algo correu mal</h1>
          <p>
            Ocorreu um erro inesperado ao mostrar esta página. Os teus dados não foram afetados —
            podes recarregar ou voltar ao início.
          </p>
          <code className="error-boundary-detail">{this.state.message}</code>
          <div className="error-boundary-actions">
            <button type="button" className="l-btn l-btn-primary" onClick={this.handleReload}>
              <i className="fas fa-rotate-right" /> Recarregar
            </button>
            <a className="l-btn l-btn-ghost" href="/">
              Voltar ao início
            </a>
          </div>
        </div>
      </div>
    )
  }
}
