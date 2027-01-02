import business from '../../content/settings/business.json' with { type: 'json' }
import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react'
import {
  LayoutDashboard,
  Inbox,
  PanelsTopLeft,
  Radar,
  Megaphone,
  Images,
  PanelLeftOpen,
  PanelLeftClose,
  Sparkles,
  CircleUserRound,
  RefreshCw,
  Search,
  CalendarDays,
  ChevronDown,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  ChevronsUpDown
} from 'lucide-react'
import { client, message, type Api, type Me, type Sync } from './api.js'
import { dashboardRoute, isTool, tools } from './routes.js'
import { Dashboard, IntakeStatus, SiteRequests } from './Dashboard.js'
import { Records, type Selection } from './Records.js'
import { Blank, format, initials, type View, type Navigate } from './ui.js'
import type { Day, Entry, Scope } from '../shared.js'

const Contact = lazy(() => import('./Contact.js').then((x) => ({ default: x.Contact })))
const Assistant = lazy(() => import('./Assistant.js'))
const Passkeys = lazy(() => import('./login.js').then((x) => ({ default: x.Passkeys })))
const Centro = lazy(() => import('../inteligencia/Centro.js'))
const Redes = lazy(() => import('../inteligencia/Redes.js'))
const nav = [
  ['Meu dia', LayoutDashboard],
  ['Entradas', Inbox],
  ['Oportunidades', PanelsTopLeft],
  ['Centro de Inteligência', Radar],
  ['Anúncios', Megaphone],
  ['Imagens para redes', Images],
  ['Minha conta', CircleUserRound]
] as const
const all: Selection = { filter: 'all', query: '' }

function Account({ me, sync, exit, go }: { me: Me; sync?: Sync; exit: () => void; go: Navigate }) {
  return (
    <div className="account">
      <section className="panel">
        <h2>
          <ShieldCheck />
          Acesso e segurança
        </h2>
        <p>
          {me.name} · {me.role === 'manager' ? 'Gestão' : 'Atendimento'}
        </p>
        {me.demo ? (
          <p>
            Ambiente local com dados fictícios. As alterações são apagadas quando o servidor é reiniciado. Use
            apenas dados de teste.
          </p>
        ) : (
          <Passkeys csrf={me.csrf} onExit={exit} />
        )}
      </section>
      {sync && <SiteRequests me={me} sync={sync} go={go} />}
    </div>
  )
}

export default function App({ me, exit, preview }: { me: Me; exit: () => void; preview?: Api }) {
  const api = useMemo(() => preview ?? client(me.csrf, exit), [me, exit, preview])
  const [expanded, setExpanded] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [view, setView] = useState<View>(() => me.demo ? 'Meu dia' : dashboardRoute(location.pathname).view)
  const inCenter = isTool(view)
  const [selection, setSelection] = useState(all)
  const [selected, setSelected] = useState<Entry>()
  const [data, setData] = useState<Day & { sync: Sync }>()
  const [scope, setScope] = useState<Scope>('mine')
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [chat, setChat] = useState(false)
  const [search, setSearch] = useState('')
  const [searchMobile, setSearchMobile] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const [generation, setGeneration] = useState(0)
  const refresh = useCallback(() => setRevision((x) => x + 1), [])
  const go: Navigate = (target, filter = 'all', query = '', stage) => {
    if (me.demo && isTool(target)) return
    history.replaceState(null, '', isTool(target) ? tools[target] : '/dashboard')
    setMobile(false)
    setSearchMobile(false)
    setSelected(undefined)
    setView(target)
    setChat(false)
    setSelection({ filter, query, stage })
    setSearch(query)
    setGeneration((x) => x + 1)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    if (inCenter) return
    let live = true
    setLoading(true)
    setError('')
    api
      .get<Day & { sync: Sync }>('meu-dia?scope=' + scope)
      .then((day) => {
        if (live) setData(day)
      })
      .catch((e) => {
        if (live) setError(message(e))
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [api, scope, revision, inCenter])
  useEffect(() => {
    let hiddenAt = 0
    const onReturn = () => {
      if (document.hidden) hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > 5 * 60000) {
        setChat(false)
        setSelected(undefined)
        setData(undefined)
        refresh()
      }
    }
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobile) requestAnimationFrame(() => toggle.current?.focus())
        setMobile(false)
        setSearchMobile(false)
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'k' && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        setSearchMobile(true)
        requestAnimationFrame(() => searchRef.current?.focus())
      }
    }
    document.addEventListener('visibilitychange', onReturn)
    document.addEventListener('keydown', keys)
    return () => {
      document.removeEventListener('visibilitychange', onReturn)
      document.removeEventListener('keydown', keys)
    }
  }, [refresh, mobile])
  useEffect(() => {
    if (!mobile) return
    document.querySelector<HTMLButtonElement>('.rail nav button')?.focus()
    const media = window.matchMedia('(min-width:801px)')
    const reset = () => setMobile(false)
    media.addEventListener('change', reset)
    return () => media.removeEventListener('change', reset)
  }, [mobile])
  useEffect(() => {
    if (me.demo || preview) return
    // A local timer hides unattended data. No server heartbeat or background refresh.
    const timer = setTimeout(exit, 30 * 60000)
    return () => clearTimeout(timer)
  }, [me, exit, preview, revision, selected, view])
  async function logout() {
    if (preview) return exit()
    if (me.demo) {
      await api.post('demo/exit', {}).then(
        () => location.replace('/'),
        () => location.reload()
      )
      return
    }
    try {
      await (await import('./login.js')).signOut(me.csrf)
    } catch {
      window.alert('Saída não confirmada. Feche o navegador se estiver em um aparelho compartilhado.')
    } finally {
      exit()
    }
  }
  const date = format(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div className={'app' + (expanded ? ' expanded' : '') + (mobile ? ' mobile-open' : '')}>
      <a href="#conteudo" className="skip">
        Ir para o conteúdo
      </a>
      {mobile && <button aria-label="Fechar menu" className="veil" onClick={() => setMobile(false)} />}
      <aside className="rail" id="sidebar">
        <button className="rail-logo" aria-label={business.brandName} onClick={() => go('Meu dia')}>
          <img width="36" height="36" src={import.meta.env.BASE_URL + 'marca.svg'} alt="" />
          <span>{business.brandName}</span>
        </button>
        <nav aria-label="Navegação do CRM">
          {nav.filter(([label]) => !me.demo || !isTool(label)).map(([label, Icon]) => (
            <button
              key={label}
              title={label}
              aria-label={label}
              aria-current={view === label ? 'page' : undefined}
              onClick={() => go(label)}
            >
              <Icon size={21} />
              <span>{Icon === Radar ? 'Inteligência' : label}</span>
            </button>
          ))}
        </nav>
        <div className="rail-bottom">
          <button onClick={logout} title="Sair" aria-label="Sair">
            <LogOut size={20} />
            <span>Sair</span>
          </button>
          <button
            className="collapse"
            title={expanded ? 'Recolher menu' : 'Expandir menu'}
            aria-label={expanded ? 'Recolher menu' : 'Expandir menu'}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? <PanelLeftClose /> : <PanelLeftOpen />}
            <span>Recolher</span>
          </button>
        </div>
      </aside>
      <div className="workspace" inert={mobile}>
        <header className={'top' + (searchMobile ? ' searching' : '')}>
          <button
            className="icon mobile-only"
            ref={toggle}
            aria-controls="sidebar"
            aria-label="Menu principal"
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            <Menu />
          </button>
          <div className="brand">
            <strong>{business.brandName}</strong>
            <span className="crm-label">CRM</span>
          </div>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault()
              if (search.trim().length >= 2) go('Entradas', 'all', search.trim())
            }}
          >
            <Search size={17} />
            <input
              ref={searchRef}
              value={search}
              minLength={2}
              maxLength={100}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Buscar contatos"
              placeholder="Buscar nome, empresa ou telefone"
              autoComplete="off"
              required
            />
            <kbd>Ctrl K</kbd>
            <button
              className="mobile-only icon"
              type="button"
              aria-label="Fechar busca"
              onClick={() => setSearchMobile(false)}
            >
              <X />
            </button>
          </form>
          <button
            aria-label="Abrir busca"
            className="mobile-only icon mobile-search"
            onClick={() => {
              setSearchMobile(true)
              requestAnimationFrame(() => searchRef.current?.focus())
            }}
          >
            <Search />
          </button>
          <button
            className="profile"
            onClick={() => go('Minha conta')}
            aria-label={'Minha conta · ' + me.name}
          >
            <span className="avatar">{initials(me.name)}</span>
            <span>
              <b>{me.name}</b>
              <small>{me.role === 'manager' ? 'Gestão' : 'Atendimento'}</small>
            </span>
            <ChevronDown size={16} />
          </button>
        </header>
        <main id="conteudo">
          <div className="titlebar">
            <div>
              <div className="heading">
                <h1>{view}</h1>
                {me.demo && <small className="demo">Demonstração</small>}
                {preview && <small className="demo">Prévia local</small>}
              </div>
              <div className="date">
                <CalendarDays size={15} />
                {date}
              </div>
            </div>
            <div className="toolbar">
              {!inCenter && me.role === 'manager' && view !== 'Minha conta' && (
                <label className="scope">
                  <select
                    value={scope}
                    aria-label="Dados de"
                    onChange={(e) => {
                      setData(undefined)
                      setScope(e.target.value as Scope)
                      setGeneration((x) => x + 1)
                    }}
                  >
                    <option value="mine">Meus atendimentos</option>
                    <option value="team">Toda a equipe</option>
                  </select>
                  <ChevronsUpDown size={15} />
                </label>
              )}
              <button
                className="primary"
                disabled={!inCenter && loading}
                aria-label="Atualizar"
                title="Recarregar os dados do CRM"
                onClick={refresh}
              >
                <RefreshCw size={16} />
                <span>Atualizar</span>
              </button>
            </div>
          </div>
          {!inCenter && error && <p role="alert">{error}</p>}
          {!inCenter && !data && loading && <Blank>Carregando…</Blank>}
          {preview && !inCenter && <p className="intake-hint">Prévia sem conexão ao banco. Os contatos e as chaves de acesso ficam no CRM da escola.</p>}
          {!preview && !inCenter && data?.sync && view !== 'Minha conta' && !me.demo && (
            <IntakeStatus sync={data.sync} manager={me.role === 'manager'} go={go} />
          )}
          {data && view === 'Meu dia' && <Dashboard data={data} go={go} open={setSelected} />}
          {inCenter && (
            <Suspense fallback={<Blank>Carregando inteligência…</Blank>}>
              {view === 'Imagens para redes'
                ? <Redes key={revision} slug={dashboardRoute(location.pathname).slug} />
                : <Centro key={revision} client={api} adsRoute={view === 'Anúncios'} />}
            </Suspense>
          )}
          {data && (view === 'Entradas' || view === 'Oportunidades') && (
            <Records
              key={generation}
              api={api}
              agents={data.agents}
              scope={scope}
              deals={view === 'Oportunidades'}
              selection={selection}
              open={setSelected}
              revision={revision}
            />
          )}
          {view === 'Minha conta' && (preview
            ? <a className="secondary" href={business.siteUrl + '/login/'}>Abrir login da escola</a>
            : <Account me={me} sync={data?.sync} exit={exit} go={go} />)}
        </main>
      </div>
      {data && !inCenter && !mobile && (
        <button
          className="fab"
          aria-label="Abrir assistente"
          title="Assistente"
          onClick={() => setChat(true)}
        >
          <Sparkles size={25} />
        </button>
      )}
      <Suspense fallback={<div className="loading">Carregando…</div>}>
        {data && selected && (
          <Contact
            entry={selected}
            api={api}
            me={me}
            agents={data.agents}
            onClose={() => setSelected(undefined)}
            onChange={refresh}
          />
        )}
        {data && chat && <Assistant data={data} go={go} onClose={() => setChat(false)} />}
      </Suspense>
    </div>
  )
}
