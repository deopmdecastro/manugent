// ============================================================================
// Chat de IA do site público — componente partilhado
// - Streaming (SSE) com fallback automático para o endpoint não-streaming
// - Renderização de markdown leve (negrito, listas, código, links)
// - Botão de copiar, "tentar de novo", estado de erro amigável
// - Indicador de modo (agente IA vs. base de conhecimento local)
// ============================================================================

import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import { apiClient } from '../../services/apiClient'

export type ChatRole = 'user' | 'assistant'
export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  pending?: boolean
  failed?: boolean
  mode?: 'live' | 'local'
  provider?: string
  model?: string
  latencyMs?: number
}

export interface UseAiChatOptions {
  scope: 'public_support' | 'landing_ai_demo' | 'app'
  sessionKey: string
  storageKey?: string
  /** Mantém o histórico em localStorage para sobreviver a recarregamentos */
  persist?: boolean
}

export interface AiChatState {
  messages: ChatMessage[]
  input: string
  setInput: (value: string) => void
  sending: boolean
  error: string | null
  send: (text?: string) => Promise<void>
  retry: () => Promise<void>
  clear: () => void
  streaming: boolean
  mode: 'live' | 'local' | null
}

function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function getOrCreateSessionId(key: string): string {
  try {
    const existing = window.sessionStorage.getItem(key)
    if (existing) return existing
    const id = newId()
    window.sessionStorage.setItem(key, id)
    return id
  } catch {
    return `anon-${Date.now()}`
  }
}

export function useAiChat({ scope, sessionKey, storageKey, persist = false }: UseAiChatOptions): AiChatState {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (!persist || !storageKey) return []
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? (JSON.parse(raw) as ChatMessage[]).filter(m => !m.pending) : []
    } catch {
      return []
    }
  })
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mode, setMode] = useState<'live' | 'local' | null>(null)
  const sessionIdRef = useRef<string>('')
  const lastUserMessageRef = useRef<string>('')

  useEffect(() => {
    sessionIdRef.current = getOrCreateSessionId(sessionKey)
  }, [sessionKey])

  useEffect(() => {
    if (!persist || !storageKey) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.filter(m => !m.pending)))
    } catch {
      /* quota cheia — ignora */
    }
  }, [messages, persist, storageKey])

  const appendAssistant = useCallback((updater: (msg: ChatMessage) => ChatMessage) => {
    setMessages(current => {
      const idx = current.findLastIndex(m => m.role === 'assistant' && m.pending)
      if (idx === -1) return current
      const next = [...current]
      next[idx] = updater(next[idx])
      return next
    })
  }, [])

  const runRequest = useCallback(async (history: ChatMessage[], text: string) => {
    const assistantId = newId()
    setMessages(current => [...current, { id: assistantId, role: 'assistant', content: '', pending: true }])
    setSending(true)
    setStreaming(false)
    setError(null)

    const payloadHistory = history
      .filter(m => !m.pending && !m.failed)
      .slice(-10)
      .map(m => ({ role: m.role, content: m.content }))

    // 1) Tenta streaming (perceção de resposta muito mais rápida)
    try {
      const response = await fetch('/api/ai/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({
          message: text,
          history: payloadHistory,
          context: { scope },
        }),
      })
      if (!response.ok || !response.body || !String(response.headers.get('content-type')).includes('text/event-stream')) {
        throw new Error('stream-unavailable')
      }

      setStreaming(true)
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let fullText = ''
      let finished = false

      while (!finished) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const events = buffer.split('\n\n')
        buffer = events.pop() ?? ''
        for (const raw of events) {
          const lines = raw.split('\n')
          const eventLine = lines.find(l => l.startsWith('event:'))
          const dataLine = lines.find(l => l.startsWith('data:'))
          if (!eventLine || !dataLine) continue
          const event = eventLine.slice(6).trim()
          let data: Record<string, unknown> = {}
          try { data = JSON.parse(dataLine.slice(5).trim()) } catch { continue }

          if (event === 'meta') {
            const metaMode = (data.mode as 'live' | 'local') ?? 'live'
            setMode(metaMode)
            appendAssistant(m => ({
              ...m,
              mode: metaMode,
              provider: data.provider as string | undefined,
              model: data.model as string | undefined,
              latencyMs: data.latencyMs as number | undefined,
            }))
          } else if (event === 'delta') {
            fullText += String(data.text ?? '')
            appendAssistant(m => ({ ...m, content: fullText }))
          } else if (event === 'error') {
            throw new Error(String(data.message ?? 'Erro no agente de IA'))
          } else if (event === 'done') {
            finished = true
          }
        }
      }

      appendAssistant(m => ({ ...m, pending: false, content: fullText || m.content }))
      setStreaming(false)
      setSending(false)
      return
    } catch (streamError) {
      // 2) Fallback: endpoint normal. Se também falhar, mostramos erro amigável.
      setStreaming(false)
      try {
        const data = await apiClient<{
          text: string
          mode?: 'live' | 'local'
          provider?: string
          model?: string
          latencyMs?: number
          error?: string
        }>('/api/ai/chat', {
          method: 'POST',
          body: JSON.stringify({
            message: text,
            history: payloadHistory,
            context: { scope },
            sessionId: sessionIdRef.current,
          }),
        })
        setMode(data.mode ?? 'live')
        appendAssistant(m => ({
          ...m,
          pending: false,
          failed: !data.text,
          content: data.text || 'Não consegui gerar uma resposta. Tenta reformular a pergunta.',
          mode: data.mode,
          provider: data.provider,
          model: data.model,
          latencyMs: data.latencyMs,
        }))
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Falha de ligação.'
        setError(message.includes('fetch') || message.includes('Failed') ? 'Sem ligação ao servidor. Verifica a tua rede e tenta novamente.' : message)
        appendAssistant(m => ({ ...m, pending: false, failed: true, content: '' }))
      } finally {
        setSending(false)
      }
      void streamError
    }
  }, [appendAssistant, scope])

  const send = useCallback(async (text?: string) => {
    const value = (text ?? input).trim()
    if (!value || sending) return
    lastUserMessageRef.current = value
    const userMessage: ChatMessage = { id: newId(), role: 'user', content: value }
    const history = messages
    setMessages(current => [...current, userMessage])
    setInput('')
    await runRequest(history, value)
  }, [input, messages, runRequest, sending])

  const retry = useCallback(async () => {
    const lastUser = [...messages].reverse().find(m => m.role === 'user')?.content ?? lastUserMessageRef.current
    if (!lastUser || sending) return
    // Remove a última resposta falhada antes de repetir
    setMessages(current => {
      const next = [...current]
      while (next.length && next[next.length - 1].role === 'assistant') next.pop()
      return next
    })
    await runRequest(messages.filter(m => m.role === 'user'), lastUser)
  }, [messages, runRequest, sending])

  const clear = useCallback(() => {
    setMessages([])
    setError(null)
    setMode(null)
    if (persist && storageKey) {
      try { localStorage.removeItem(storageKey) } catch { /* noop */ }
    }
  }, [persist, storageKey])

  return { messages, input, setInput, sending, error, send, retry, clear, streaming, mode }
}

// ── Renderização de markdown leve ───────────────────────────────────────────
// Suficiente para o que os LLM produzem aqui (negrito, listas, código, links)
// sem adicionar uma dependência de 30 kB ao bundle público.
function renderInline(text: string, keyPrefix: string) {
  const nodes: Array<string | ReactElement> = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\((https?:\/\/[^\s)]+)\))/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let i = 0
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index))
    const token = match[0]
    if (token.startsWith('**')) {
      nodes.push(<strong key={`${keyPrefix}-b-${i++}`}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('`')) {
      nodes.push(<code key={`${keyPrefix}-c-${i++}`}>{token.slice(1, -1)}</code>)
    } else {
      const label = token.slice(1, token.indexOf(']'))
      const href = token.slice(token.indexOf('](') + 2, -1)
      nodes.push(
        <a key={`${keyPrefix}-a-${i++}`} href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>,
      )
    }
    lastIndex = pattern.lastIndex
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
  return nodes
}

export function ChatMarkdown({ text }: { text: string }) {
  const blocks = text.split('\n')
  const output: ReactElement[] = []
  let listItems: string[] = []
  let listType: 'ul' | 'ol' | null = null

  const flushList = () => {
    if (listItems.length === 0) return
    const items = listItems.map((item, i) => <li key={`li-${i}`}>{renderInline(item, `li-${output.length}-${i}`)}</li>)
    output.push(listType === 'ol'
      ? <ol key={`ol-${output.length}`}>{items}</ol>
      : <ul key={`ul-${output.length}`}>{items}</ul>)
    listItems = []
    listType = null
  }

  blocks.forEach((line, index) => {
    const trimmed = line.trim()
    const ordered = /^\d+[.)]\s+/.test(trimmed)
    const unordered = /^[-*•]\s+/.test(trimmed)

    if (ordered || unordered) {
      const type = ordered ? 'ol' : 'ul'
      if (listType && listType !== type) flushList()
      listType = type
      listItems.push(trimmed.replace(/^(\d+[.)]|[-*•])\s+/, ''))
      return
    }

    flushList()
    if (!trimmed) return
    if (trimmed.startsWith('### ')) {
      output.push(<h4 key={`h-${index}`}>{renderInline(trimmed.slice(4), `h-${index}`)}</h4>)
    } else if (trimmed.startsWith('## ')) {
      output.push(<h3 key={`h-${index}`}>{renderInline(trimmed.slice(3), `h-${index}`)}</h3>)
    } else {
      output.push(<p key={`p-${index}`}>{renderInline(line, `p-${index}`)}</p>)
    }
  })
  flushList()

  return <div className="chat-md">{output}</div>
}
