import {
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  ChartPie,
  Inbox,
  Clock3,
  CheckCircle2
} from 'lucide-react'
import type { Day, Stage } from '../shared.js'
import {
  Blank,
  Person,
  More,
  indicators,
  stages,
  steps,
  time,
  dayName,
  stamp,
  shortId,
  type Navigate,
  type SelectEntry
} from './ui.js'
import type { Me, Sync } from './api.js'

function Funnel({ funnel, go }: { funnel: Day['funnel']; go: Navigate }) {
  const total = Object.values(funnel).reduce((a, b) => a + b, 0)
  const slices = steps.map((step, i) => {
    const value = total ? (funnel[step] * 100) / total : 0
    const start = (steps.slice(0, i).reduce((a, k) => a + funnel[k], 0) * 100) / (total || 1)
    return { step, value, start }
  })
  return (
    <section className="panel funnel">
      <header>
        <h2>
          <ChartPie />
          Funil de vendas
        </h2>
        <button className="icon" aria-label="Abrir oportunidades" onClick={() => go('Oportunidades')}>
          <ArrowUpRight />
        </button>
      </header>
      <div className="ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {!total && <circle cx="60" cy="60" r="51" stroke="#eceef0" />}
          {slices.map(
            ({ step, value, start }) =>
              value > 0 && (
                <circle
                  key={step}
                  className={step}
                  cx="60"
                  cy="60"
                  r="51"
                  pathLength="100"
                  strokeDasharray={Math.max(0.05, value - (value < 100 ? 0.8 : 0)) + ' 100'}
                  strokeDashoffset={-start}
                />
              )
          )}
        </svg>
        <div>
          <strong>{total}</strong>
          <small>Oportunidades</small>
        </div>
      </div>
      <div className="legend">
        {steps.map((step: Stage) => (
          <button key={step} onClick={() => go('Oportunidades', 'all', '', step)}>
            <i className={'dot ' + step} />
            {stages[step]}
            <b>{funnel[step]}</b>
          </button>
        ))}
      </div>
    </section>
  )
}

export function Dashboard({ data, go, open }: { data: Day; go: Navigate; open: SelectEntry }) {
  const today = dayName(new Date().toISOString())
  return (
    <>
      <div className="metrics">
        {indicators.map(({ id, label, icon: Icon }) => (
          <button className={'metric ' + id} key={id} onClick={() => go('Entradas', id)}>
            <span className="metric-icon">
              <Icon />
            </span>
            <span>
              <span>{label}</span>
              <strong>{data.counts[id]}</strong>
            </span>
            <ArrowUpRight aria-hidden="true" size={17} />
          </button>
        ))}
      </div>
      <div className="overview">
        <section className="panel agenda">
          <header>
            <h2>
              <CalendarDays />
              Próximos retornos
            </h2>
            <More onClick={() => go('Entradas', 'today')}>Ver hoje</More>
          </header>
          <div className="agenda-row table-head">
            <span>Contato</span>
            <span>Próxima ação</span>
            <span>Horário</span>
          </div>
          {data.agenda.length === 0 && <Blank>Nenhum retorno agendado.</Blank>}
          {data.agenda.map((e) => {
            const next = e.next!
            const late = Date.parse(next.at) < Date.now()
            return (
              <button key={e.id} className="agenda-row record" onClick={() => open(e)}>
                <Person entry={e} />
                <span className="task">{next.task}</span>
                <span className={'when' + (late ? ' late' : '')}>
                  <span>
                    <Clock3 size={14} />
                    {time(next.at)}
                  </span>
                  {late ? (
                    <small>Atrasado</small>
                  ) : (
                    dayName(next.at) !== today && <small>{dayName(next.at)}</small>
                  )}
                </span>
                <ChevronRight size={17} />
              </button>
            )
          })}
        </section>
        <Funnel funnel={data.funnel} go={go} />
        <section className="panel recent">
          <header>
            <h2>
              <Inbox />
              Últimas entradas
            </h2>
            <More onClick={() => go('Entradas')}>Ver todas</More>
          </header>
          {data.recent.length === 0 && <Blank>Nenhum pedido nesta seleção.</Blank>}
          {data.recent.map((e) => (
            <button key={e.id} className="record recent-row" onClick={() => open(e)}>
              <span className="truncate">
                <b>{e.subject}</b>
                <small>{e.name ?? shortId(e.id)}</small>
              </span>
              <span className={'tag ' + e.status}>{e.owner || 'Nova'}</span>
              <span>{stamp(e.receivedAt)}</span>
              <ChevronRight size={17} />
            </button>
          ))}
        </section>
      </div>
    </>
  )
}

export function IntakeStatus({ sync, manager, go }: { sync: Sync; manager: boolean; go: Navigate }) {
  if (sync.lastImport)
    return (
      <button className="source-state" onClick={() => go('Entradas')}>
        <CheckCircle2 size={15} />
        Última entrada no CRM · {stamp(sync.lastImport)}
        <ChevronRight size={15} />
      </button>
    )
  return (
    <div className="intake-hint">
      <Inbox size={17} />
      <span>Os novos pedidos do site aparecem na fila comum. Clique em Atualizar para conferir.</span>
      {manager && <More onClick={() => go('Minha conta')}>Como importar o histórico</More>}
    </div>
  )
}

export function SiteRequests({ me, sync, go }: { me: Me; sync: Sync; go: Navigate }) {
  return (
    <section className="panel">
      <h2>
        <Inbox />
        Pedidos do site
      </h2>
      <p>
        {me.demo
          ? 'A demonstração usa uma fila local de exemplo.'
          : 'A fila reúne os pedidos enviados pelo formulário integrado ao CRM. Conversas do WhatsApp e mensagens de e-mail ficam nos respectivos canais.'}
      </p>
      {sync.lastImport && <p>Última entrada no CRM · {stamp(sync.lastImport)}</p>}
      <More onClick={() => go('Entradas', 'new')}>Abrir fila de novos pedidos</More>
      {!me.demo && me.role === 'manager' && (
        <div className="import-guide">
          <h3>Importar o histórico</h3>
          <p>
            Para recuperar pedidos antigos com WhatsApp, baixe o CSV de envios verificados do formulário contato. Na raiz
            do projeto, substitua o caminho abaixo pelo local do arquivo e execute o comando.
          </p>
          <code>npm run forms:import -- "caminho.csv"</code>
          <p>Confira o resultado no terminal e clique em Atualizar no CRM.</p>
        </div>
      )}
    </section>
  )
}
