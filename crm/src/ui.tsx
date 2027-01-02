import { useEffect, useRef, type ReactNode } from 'react'
import { X, ChevronRight, Inbox, CalendarDays, Clock3, FileText } from 'lucide-react'
import type { Entry, Filter, Stage, Status } from '../shared.js'

export const labels: Record<Status, string> = {
  new: 'Nova',
  active: 'Em atendimento',
  waiting: 'Aguardando retorno',
  closed: 'Concluída'
}
export const stages: Record<Stage, string> = {
  conversation: 'Em conversa',
  proposal: 'Proposta enviada',
  negotiation: 'Negociação',
  won: 'Ganha',
  lost: 'Perdida'
}
export const steps = Object.keys(stages) as Stage[]
export const indicators = [
  { id: 'new', label: 'Novas entradas', icon: Inbox },
  { id: 'today', label: 'Retornos hoje', icon: CalendarDays },
  { id: 'overdue', label: 'Atrasados', icon: Clock3 },
  { id: 'proposals', label: 'Propostas abertas', icon: FileText }
] as const
export type View = 'Meu dia' | 'Entradas' | 'Oportunidades' | 'Minha conta' | 'Centro de Inteligência' | 'Anúncios' | 'Imagens para redes'
export type Navigate = (view: View, filter?: Filter, query?: string, stage?: Stage) => void
export type SelectEntry = (entry: Entry) => void
export const format = (date: Date | string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleString('pt-BR', { ...options, timeZone: 'America/Sao_Paulo' })
export const time = (date: string) => format(date, { hour: '2-digit', minute: '2-digit' })
export const stamp = (date: string) =>
  format(date, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
export const dayName = (date: string) => format(date, { day: '2-digit', month: '2-digit' })
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
export const money = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const shortId = (id: string) => '#' + id.slice(0, 6).toUpperCase()

export function Avatar({ name }: { name: string }) {
  return (
    <span className={'avatar tone' + (name.charCodeAt(0) % 6)} aria-hidden="true">
      {initials(name)}
    </span>
  )
}
export function Person({ entry: e }: { entry: Entry }) {
  return (
    <span className="person">
      {e.name ? (
        <Avatar name={e.name} />
      ) : (
        <span className="avatar private">
          <Inbox size={17} />
        </span>
      )}
      <span>
        <b>{e.name ?? e.subject}</b>
        <small>{e.name ? e.company || e.subject : shortId(e.id)}</small>
      </span>
    </span>
  )
}
export function More({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="text-link" onClick={onClick}>
      {children}
      <ChevronRight size={15} />
    </button>
  )
}
export function Drawer({
  title,
  children,
  onClose,
  kind = ''
}: {
  title: string
  children: ReactNode
  onClose: () => void
  kind?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    el.showModal()
    return () => {
      el.close()
      document.body.style.overflow = overflow
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={'drawer ' + kind}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="drawer-wrap">
        <header>
          <h2>{title}</h2>
          <button className="icon" onClick={onClose} aria-label="Fechar">
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Blank({ children }: { children: ReactNode }) {
  return <p className="blank">{children}</p>
}
