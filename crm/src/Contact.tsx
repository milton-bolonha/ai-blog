import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  CalendarPlus,
  MessageCircle,
  Mail,
  Phone,
  CircleDollarSign,
  ClipboardCheck,
  UserRound,
  Check
} from 'lucide-react'
import type { Activity, Command, Detail, Entry, Page, Stage, User } from '../shared.js'
import { message, type Api } from './api.js'
import { acceptsDeal } from '../shared.js'
import { Blank, Drawer, labels, money, Person, shortId, stages, stamp, steps } from './ui.js'

type FormName = 'note' | 'contact' | 'schedule' | 'close' | 'assign' | 'reopen' | 'stage' | 'deal' | 'link'
type Draft = Command extends infer T ? (T extends Command ? Omit<T, 'version'> : never) : never

function Action({
  entry: e,
  form,
  agents,
  run
}: {
  entry: Detail
  form: FormName
  agents: User[]
  run: (cmd: Draft) => void
}) {
  const [stage, setStage] = useState<Stage | ''>('')
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const data = new FormData(ev.currentTarget)
    const field = (key: string) => String(data.get(key) || '').trim()
    switch (form) {
      case 'note':
        return run({ action: form, body: field('body') })
      case 'schedule':
        return run({ action: form, at: field('at') + ':00-03:00', task: field('task') })
      case 'contact':
        return run({
          action: form,
          name: field('name'),
          company: field('company'),
          contactVersion: e.contact?.version
        })
      case 'assign':
        return run({ action: form, ownerId: field('ownerId'), reason: field('reason') })
      case 'deal':
        return run({
          action: form,
          solution: field('solution'),
          cents: field('price') ? Math.round(Number(field('price')) * 100) : undefined
        })
      case 'stage':
        if (stage) run({ action: form, stage, reason: stage === 'lost' ? field('reason') : undefined })
        return
      case 'close':
        return run({ action: form, result: field('result') })
      case 'reopen':
        return run({ action: form, reason: field('reason') })
      case 'link':
        return run({ action: form, contactId: field('contactId') })
    }
  }
  const text = {
    note: 'Salvar nota',
    schedule: 'Salvar retorno',
    contact: 'Salvar contato',
    assign: 'Confirmar atribuição',
    deal: 'Abrir oportunidade',
    stage: 'Salvar etapa',
    close: 'Confirmar conclusão',
    reopen: 'Reabrir entrada',
    link: 'Confirmar vínculo'
  }
  return (
    <form className="action-form" onSubmit={submit}>
      {form === 'note' && (
        <label>
          Resumo da conversa
          <textarea name="body" rows={3} maxLength={1200} required />
        </label>
      )}
      {form === 'schedule' && (
        <>
          <label>
            Próxima ação
            <input name="task" maxLength={160} defaultValue={e.next?.task} required />
          </label>
          <label>
            Data e hora de Brasília
            <input name="at" type="datetime-local" required />
          </label>
        </>
      )}
      {form === 'contact' && (
        <>
          <label>
            Nome
            <input name="name" defaultValue={e.contact?.name || e.name} maxLength={100} required />
          </label>
          <label>
            Empresa
            <input name="company" maxLength={100} defaultValue={e.company || ''} />
          </label>
        </>
      )}
      {form === 'link' && (
        <label>
          Confirme se é a mesma pessoa
          <select name="contactId" defaultValue="" required>
            <option value="">Selecione a ficha</option>
            {e.suggestions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.company || shortId(s.id)}
              </option>
            ))}
          </select>
        </label>
      )}
      {form === 'assign' && (
        <label>
          Novo responsável
          <select name="ownerId" required defaultValue="">
            <option value="">Selecione</option>
            {agents
              .filter((a) => a.id !== e.ownerId)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
          </select>
        </label>
      )}
      {form === 'deal' && (
        <>
          <label>
            Solução
            <input name="solution" defaultValue={e.subject} required maxLength={160} />
          </label>
          <label>
            Valor estimado em reais (opcional)
            <input name="price" type="number" step="0.01" max="21474836.47" min="0" />
          </label>
        </>
      )}
      {form === 'stage' && (
        <label>
          Nova etapa
          <select value={stage} onChange={(ev) => setStage(ev.target.value as Stage)} required>
            <option value="">Selecione</option>
            {steps
              .filter((s) => s !== e.deal?.stage)
              .map((s) => (
                <option key={s} value={s}>
                  {stages[s]}
                </option>
              ))}
          </select>
        </label>
      )}
      {(stage === 'lost' || form === 'assign' || form === 'reopen') && (
        <label>
          Motivo
          <input name="reason" maxLength={160} required />
        </label>
      )}
      {form === 'close' && (
        <label>
          Resultado do atendimento
          <textarea name="result" maxLength={500} required />
        </label>
      )}
      <button className="primary">{text[form]}</button>
    </form>
  )
}

type Props = { api: Api; entry: Entry; me: User; agents: User[]; onClose: () => void; onChange: () => void }
export function Contact({ api, entry, me, agents, onClose, onChange }: Props) {
  const [detail, setDetail] = useState<Detail>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [form, setForm] = useState<FormName>()
  const pending = useRef<{ signature: string; key: ReturnType<typeof crypto.randomUUID> } | undefined>(
    undefined
  )
  const path = 'entradas/' + entry.id
  const reload = async () => setDetail(await api.get<Detail>(path))
  useEffect(() => {
    if (entry.status !== 'new' || me.role === 'manager') reload().catch((err) => setError(message(err)))
  }, [entry.id])
  async function execute(job: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    setInfo('')
    try {
      await job()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }
  const run = (draft: Draft) =>
    execute(async () => {
      const cmd = { ...draft, version: detail?.version ?? entry.version }
      const signature = JSON.stringify(cmd)
      if (pending.current?.signature !== signature) pending.current = { signature, key: crypto.randomUUID() }
      await api.command(entry.id, cmd, pending.current.key)
      pending.current = undefined
      setForm(undefined)
      setInfo('Alteração salva.')
      onChange()
      await reload()
    })
  const more = () =>
    execute(async () => {
      if (!detail?.historyCursor) return
      const page = await api.get<Page<Activity>>(path + '/historico?cursor=' + detail.historyCursor)
      setDetail({ ...detail, history: detail.history.concat(page.items), historyCursor: page.cursor })
    })
  const e = detail
  const openDeal = e?.deal && !['lost', 'won'].includes(e.deal.stage)
  const toggle = (action: FormName) => {
    setForm(form === action ? undefined : action)
    setInfo('')
  }
  return (
    <Drawer title={'Atendimento ' + shortId(entry.id)} onClose={onClose}>
      <div className="drawer-content">
        {!e && entry.status !== 'new' && !error && <Blank>Carregando ficha…</Blank>}
        {!e && entry.status === 'new' && (
          <>
            <h3>{entry.subject}</h3>
            <p>Assuma esta entrada para consultar os dados do contato.</p>
            <button className="primary" disabled={busy} onClick={() => run({ action: 'claim' })}>
              Assumir entrada
            </button>
          </>
        )}
        {e && (
          <>
            <div className="between">
              <Person entry={e} />
              <span className={'tag ' + e.status}>{labels[e.status]}</span>
            </div>
            <div className="channels">
              <span>
                <Phone />
                {e.phone}
              </span>
              {e.email && (
                <span>
                  <Mail />
                  {e.email}
                </span>
              )}
            </div>
            <p className="muted">
              {e.owner || 'Sem responsável'} · {stamp(e.receivedAt)}
            </p>
            <div className="original">
              <b>{e.subject}</b>
              <p>{e.message}</p>
            </div>
            <fieldset disabled={busy}>
              {e.next && (
                <div className="next">
                  <b>
                    {stamp(e.next.at)} · {e.next.task}
                  </b>
                  <div className="actions">
                    <button onClick={() => run({ action: 'complete' })}>
                      <Check />
                      Retorno realizado
                    </button>
                    <button onClick={() => run({ action: 'cancel' })}>Cancelar retorno</button>
                  </div>
                </div>
              )}
              {e.deal && (
                <div className="deal-info">
                  <b>{e.deal.solution}</b> · {stages[e.deal.stage]}
                  {e.deal.cents !== null && ' · ' + money(e.deal.cents)} {e.deal.reason}
                </div>
              )}
              <div className="actions">
                {e.status === 'new' && (
                  <button className="primary" onClick={() => run({ action: 'claim' })}>
                    Assumir entrada
                  </button>
                )}
                {e.status !== 'closed' && e.ownerId && (
                  <>
                    <button onClick={() => toggle('note')}>
                      <MessageCircle />
                      Registrar conversa
                    </button>
                    <button onClick={() => toggle('schedule')}>
                      <CalendarPlus />
                      {e.next ? 'Reagendar' : 'Agendar retorno'}
                    </button>
                    <button onClick={() => toggle('contact')}>
                      <UserRound />
                      {e.contact ? 'Editar contato' : 'Criar contato'}
                    </button>
                    {!!e.suggestions.length && (
                      <button onClick={() => toggle('link')}>Vincular ficha existente</button>
                    )}
                    {!e.deal && acceptsDeal(e.subject) && (
                      <button onClick={() => toggle('deal')}>
                        <CircleDollarSign />
                        Nova oportunidade
                      </button>
                    )}
                    {openDeal ? (
                      <button onClick={() => toggle('stage')}>Mudar etapa</button>
                    ) : (
                      <button onClick={() => toggle('close')}>
                        <ClipboardCheck />
                        Concluir atendimento
                      </button>
                    )}
                  </>
                )}
                {me.role === 'manager' &&
                  (e.status === 'closed' ? (
                    <button onClick={() => toggle('reopen')}>Reabrir</button>
                  ) : (
                    <button onClick={() => toggle('assign')}>Atribuir</button>
                  ))}
              </div>
              {form && <Action key={form} entry={e} agents={agents} form={form} run={run} />}
            </fieldset>
          </>
        )}
        {error && (
          <div role="alert">
            {error}{' '}
            <button
              onClick={() =>
                execute(async () => {
                  setForm(undefined)
                  await reload()
                })
              }
            >
              Atualizar ficha
            </button>
          </div>
        )}
        {info && <p role="status">{info}</p>}
        {e && (
          <>
            <h3>Histórico</h3>
            <ol className="timeline">
              {e.history.map((a) => (
                <li key={a.id}>
                  <small>
                    {stamp(a.at)} · {a.author || 'Formulário do site'}
                  </small>
                  <p>{a.body}</p>
                </li>
              ))}
            </ol>
            {e.historyCursor && (
              <button disabled={busy} className="secondary" onClick={more}>
                Ver mais
              </button>
            )}
          </>
        )}
      </div>
    </Drawer>
  )
}
