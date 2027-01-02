import { useEffect, useState } from 'react'
import { ArrowUpRight, Search, Sparkles } from 'lucide-react'
import { message } from '../src/api.js'
import type { Client } from './Centro.js'
import type { References, SearchEntry } from './referencias.js'

type Row = References['matches'][number]
export type Inspiration = { row: Row; term: string }
type Choose = (reference: Inspiration) => void
type Result = { entry: SearchEntry; saved: boolean }
const endpoint = 'inteligencia/anuncios'
const key = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

function Pieces({ rows, term, choose }: { rows: Row[]; term: string; choose: Choose }) {
  const [limit, setLimit] = useState(6)
  return <>
    <div className="ad-grid">{rows.slice(0, limit).map((row, index) =>
      <article className="ic-detail ad-card" key={index}>
        <header>
          <span className="ic-key">{row.name}</span>
          {row.advertiser && <strong>{row.advertiser}</strong>}
        </header>
        <h3>{row.title}</h3>
        {row.body && row.body !== row.title && <p>{row.body}</p>}
        <footer>
          <button type="button" className="ic-copy" onClick={() => choose({ row, term })}>
            <Sparkles size={16} aria-hidden /> Gerar meu anúncio
          </button>
          {row.href && <a href={row.href} target="_blank" rel="noreferrer noopener">
            Ver original <ArrowUpRight size={16} aria-hidden />
          </a>}
        </footer>
      </article>
    )}</div>
    {limit < rows.length && <button className="ic-reset" type="button"
      onClick={() => setLimit(n => n + 6)}>Mostrar mais anúncios ({rows.length - limit})</button>}
  </>
}

function Results({ report, market, choose }: { report: References; market: string; choose: Choose }) {
  const { term, matches, other } = report
  return <section className="ad-results" aria-label="Resultados da pesquisa">
    <h2>{term || 'Pesquisa salva'}</h2>
    <p className="ic-note">{report.origin} · {market} · {report.date}
      {report.legacy && ' · Pesquisa local anterior à identificação da marca'}</p>
    <p role="status">{matches.length
      ? matches.length === 1 ? '1 anúncio com todos os termos' : matches.length + ' anúncios com todos os termos'
      : other.length ? 'Nenhuma peça contém todos os termos. Confira as outras referências abaixo.'
      : 'Nenhum anúncio com texto disponível nesta pesquisa. Tente um termo mais amplo.'}</p>
    <Pieces rows={matches} term={term} choose={choose} />
    {!!other.length && <details open={!matches.length}>
      <summary>Outros anúncios da pesquisa ({other.length})</summary>
      <Pieces rows={other} term={term} choose={choose} />
    </details>}
    {report.ignored > 0 && <p>Peças sem dados utilizáveis · {report.ignored}</p>}
    <p className="ic-note">As referências são da data da consulta. A posição na lista não indica vendas, cliques ou veiculação atual.</p>
  </section>
}

export default function AnunciosPesquisados({ client, market, choose }: {
  client: Client; market: string; choose: Choose
}) {
  const [items, setItems] = useState<SearchEntry[]>([])
  const [term, setTerm] = useState('')
  const [active, setActive] = useState('')
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [fromHistory, setFromHistory] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const current = items.find(item => item.id === active) ?? items[0]

  useEffect(() => {
    let mounted = true
    client.get<{ items: SearchEntry[] }>(endpoint)
      .then(result => { if (mounted) setItems(result.items) })
      .catch(e => { if (mounted) setError(message(e)) })
      .finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [client])

  async function search() {
    if (pending || loading || term.trim().length < 3) return
    setPending(true)
    setError('')
    setFromHistory(false)
    try {
      const { entry, saved } = await client.post<Result>(endpoint, { term: term.trim() })
      setItems(old => [entry, ...old.filter(item => key(item.report.term) !== key(entry.report.term))].slice(0, 20))
      setActive(entry.id)
      if (!saved) setError('Pesquisa concluída, mas não foi possível salvá-la. Você pode criar seu anúncio agora.')
    } catch (e) {
      const found = items.find(item => key(item.report.term) === key(term))
      if (found) setActive(found.id)
      setFromHistory(true)
      setError(message(e))
    } finally {
      setPending(false)
    }
  }

  return <>
    <div className="ic-detail ad-research">
      <form role="search" aria-label="Pesquisar anúncios" onSubmit={e => { e.preventDefault(); void search() }}>
        <label htmlFor="ad-query">O que você quer pesquisar?</label>
        <div className="ad-find">
          <input id="ad-query" type="search" placeholder="Ex. impressão de adesivos" maxLength={100}
            minLength={3} autoComplete="off" required disabled={pending}
            value={term} onChange={e => setTerm(e.target.value)} />
          <button className="ic-copy" disabled={pending || loading || term.trim().length < 3}>
            <Search size={17} aria-hidden />{pending ? 'Pesquisando…' : 'Pesquisar'}
          </button>
        </div>
        <small>Ad Repository · {market} · Até 20 anúncios por consulta, sem créditos de IA. Use termos comerciais, sem dados pessoais.</small>
      </form>
      {error && <p role="alert">{error}</p>}
      {fromHistory && current && <p className="ic-note">
        Mostrando a pesquisa salva de “{current.report.term}” de {current.report.date}. Você pode usá-la para criar sua arte.
      </p>}
      {pending && <p role="status">Consultando a fonte. A pesquisa anterior continua disponível.</p>}
      {loading ? <p role="status">Carregando pesquisas…</p> : !!items.length && <>
        <h3>Pesquisas recentes</h3>
        <div className="ad-history">
          {items.slice(0, expanded ? items.length : 5).map(item =>
            <button type="button" key={item.id} aria-pressed={current === item}
              onClick={() => { setActive(item.id); setTerm(item.report.term); setError(''); setFromHistory(false) }}>
              {item.report.term || item.report.date}
            </button>)}
          {items.length > 5 && <button type="button" className="ad-more" aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}>{expanded ? 'Mostrar menos' : 'Ver todas (' + items.length + ')'}</button>}
        </div>
      </>}
    </div>
    {current ? <Results key={current.id} report={current.report} market={market} choose={choose} />
      : !loading && !error && !pending && <p className="ic-note">Faça sua primeira pesquisa ou abra Meu anúncio para criar com uma oferta da escola.</p>}
  </>
}
