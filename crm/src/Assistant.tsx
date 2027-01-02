import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Send, Sparkles } from 'lucide-react'
import type { Day } from '../shared.js'
import { Drawer, type Navigate } from './ui.js'
import { answer, infer, tags, type Answer } from './assistant-commands.js'

type Chat = { question: string; reply: Answer }
export default function Assistant({ data, go, onClose }: { data: Day; go: Navigate; onClose: () => void }) {
  const [chat, setChat] = useState<Chat[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const stream = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (stream.current) stream.current.scrollTop = stream.current.scrollHeight
  }, [chat])
  async function send(raw: string) {
    const q = raw.trim()
    if (!q || busy) return
    setBusy(true)
    setInput('')
    try {
      const intent = await infer(q).catch(() => null)
      const reply = answer(intent, data)
      setChat((c) => [...c.slice(-11), { question: q, reply }])
    } finally {
      setBusy(false)
    }
  }
  return (
    <Drawer title="Assistente" onClose={onClose} kind="chat">
      <div className="assistant-intro">
        <div className="spark">
          <Sparkles />
        </div>
        <h3>Como posso ajudar?</h3>
        <p>Consulte os números desta tela ou escolha uma função rápida.</p>
        <div className="chips">
          {tags.map((tag) => (
            <button key={tag} disabled={busy} onClick={() => send(tag)}>
              {tag}
            </button>
          ))}
        </div>
      </div>
      <div ref={stream} className="messages" role="log">
        {chat.map(({ question, reply }, i) => (
          <div key={i}>
            <p className="question">{question}</p>
            <div className="reply">
              <p>{reply.text}</p>
              {(reply.board || reply.filter) && (
                <button
                  className="text-link"
                  onClick={() => {
                    onClose()
                    go(reply.board ? 'Oportunidades' : 'Entradas', reply.filter)
                  }}
                >
                  {reply.board ? 'Abrir funil' : 'Ver entradas'} <ArrowRight size={15} />
                </button>
              )}
            </div>
          </div>
        ))}
        {busy && <p>Consultando…</p>}
      </div>
      <footer>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send(input)
          }}
        >
          <input
            autoComplete="off"
            maxLength={220}
            aria-label="Pergunta ao assistente"
            placeholder="O que tenho para hoje?"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="primary" aria-label="Enviar" disabled={!input.trim() || busy}>
            <Send size={18} />
          </button>
        </form>
        <small>Classificação local · Somente leitura</small>
      </footer>
    </Drawer>
  )
}
