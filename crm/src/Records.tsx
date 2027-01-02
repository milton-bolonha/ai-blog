import { useEffect, useState } from 'react'
import { ChevronRight, ListFilter, X } from 'lucide-react'
import type { Filters, Filter, Page, Scope, User, Stage } from '../shared.js'
import { message, type Api } from './api.js'
import { Blank, Person, indicators, labels, money, stamp, stages, steps, type SelectEntry } from './ui.js'

import { subjects } from '../shared.js'
export type Selection = { filter: Filter; query: string; stage?: Stage }
type Props = {
  api: Api
  agents: User[]
  scope: Scope
  deals: boolean
  selection: Selection
  open: SelectEntry
  revision: number
}

export function Records({ api, agents, scope, deals, selection, open, revision }: Props) {
  const [filters, setFilters] = useState<Filters>({ filter: selection.filter, stage: selection.stage })
  const [more, setMore] = useState(false)
  const [page, setPage] = useState<Page>()
  const [error, setError] = useState('')
  const [nextPage, setNextPage] = useState({ cursor: '', revision })
  const cursor = nextPage.revision === revision ? nextPage.cursor : ''
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState(selection.query)
  const change = (patch: Filters) => {
    setNextPage({ cursor: '', revision })
    setFilters(patch)
  }

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    if (!cursor) setPage(undefined)
    const params = Object.fromEntries(Object.entries({ ...filters, scope, cursor }).filter(([, v]) => !!v))
    const load = query
      ? api.post<Page>('busca', { ...params, query })
      : api.get<Page>(
          (deals ? 'oportunidades' : 'entradas') + '?' + new URLSearchParams(params as Record<string, string>)
        )
    load
      .then((data) => {
        if (!cancelled)
          setPage((p) => (cursor && p ? { items: p.items.concat(data.items), cursor: data.cursor } : data))
      })
      .catch((e) => {
        if (!cancelled) setError(message(e))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [api, filters, scope, cursor, deals, query, revision])
  const current = filters.filter || 'all'
  const columns = filters.stage ? [filters.stage] : steps
  return (
    <>
      <div className="tools">
        {!deals && !query && (
          <div className="switch" aria-label="Mostrar">
            <button aria-pressed={current === 'all'} onClick={() => change({ filter: 'all' })}>
              Todas
            </button>
            {indicators.map((x) => (
              <button key={x.id} aria-pressed={current === x.id} onClick={() => change({ filter: x.id })}>
                {x.label}
              </button>
            ))}
          </div>
        )}
        {query && (
          <button
            className="secondary"
            onClick={() => {
              setQuery('')
              change({})
            }}
          >
            Busca por “{query}” <X size={16} />
          </button>
        )}
        {deals && (
          <select
            aria-label="Etapa do funil"
            value={filters.stage || ''}
            onChange={(e) => change({ stage: e.target.value as Stage })}
          >
            <option value="">Todas as etapas</option>
            {steps.map((s) => (
              <option key={s} value={s}>
                {stages[s]}
              </option>
            ))}
          </select>
        )}
        <button className="secondary" aria-expanded={more} onClick={() => setMore(!more)}>
          <ListFilter size={16} />
          Filtros
        </button>
      </div>
      {more && (
        <form
          className="panel filters"
          onSubmit={(e) => {
            e.preventDefault()
            const fields = Object.fromEntries(new FormData(e.currentTarget)) as Filters
            change({ filter: current, stage: filters.stage, ...fields })
          }}
        >
          <label>
            Desde
            <input type="date" name="from" defaultValue={filters.from} />
          </label>
          <label>
            Até
            <input type="date" name="to" defaultValue={filters.to} />
          </label>
          <label>
            Assunto
            <select name="subject" defaultValue={filters.subject}>
              <option value="">Todos</option>
              {subjects.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Situação
            <select name="status" defaultValue={filters.status}>
              <option value="">Todas</option>
              {Object.entries(labels).map(([s, l]) => (
                <option key={s} value={s}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          {scope === 'team' && (
            <label>
              Responsável
              <select name="ownerId" defaultValue={filters.ownerId}>
                <option value="">Todos</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="primary">Aplicar</button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              change({})
              setMore(false)
            }}
          >
            Limpar
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {page &&
        (deals ? (
          <div className="kanban">
            {columns.map((s) => {
              const entries = page.items.filter((e) => e.deal?.stage === s)
              return (
                <section key={s} className={'column ' + s}>
                  <h2>
                    <i className={'dot ' + s} />
                    {stages[s]} <small>{entries.length}</small>
                  </h2>
                  {entries.map((e) => (
                    <button className="panel deal-card" key={e.id} onClick={() => open(e)}>
                      <b>{e.company || e.name}</b>
                      <span>{e.deal!.solution}</span>
                      {e.deal!.cents != null && <strong>{money(e.deal!.cents)}</strong>}
                      {e.next && (
                        <small>
                          {stamp(e.next.at)} · {e.next.task}
                        </small>
                      )}
                      {e.deal?.reason && <small>{e.deal.reason}</small>}
                      <small>
                        {e.owner}
                        <ChevronRight size={15} />
                      </small>
                    </button>
                  ))}
                  {!entries.length && <Blank>Sem cartões</Blank>}
                </section>
              )
            })}
          </div>
        ) : (
          <section className="panel listing">
            <div className="list-row table-head">
              <span>Contato ou protocolo</span>
              <span>Situação</span>
              <span>Responsável</span>
              <span>Recebido em</span>
            </div>
            {page.items.map((e) => (
              <button key={e.id} className="list-row record" onClick={() => open(e)}>
                <Person entry={e} />
                <span className={'tag ' + e.status}>{labels[e.status]}</span>
                <span>{e.owner || 'Sem responsável'}</span>
                <span>{stamp(e.receivedAt)}</span>
                <ChevronRight size={17} />
              </button>
            ))}
            {!page.items.length && <Blank>Nenhuma entrada com esses filtros.</Blank>}
          </section>
        ))}
      {loading && <Blank>Carregando…</Blank>}
      {!loading && page?.cursor && (
        <button
          className="secondary load-more"
          onClick={() => setNextPage({ cursor: page.cursor!, revision })}
        >
          Carregar mais
        </button>
      )}
    </>
  )
}
