import { randomUUID } from 'node:crypto'
import type { Database } from './db.js'
import type { User, Stage } from '../shared.js'

// Fixture only. No user, session or contact from Netlify is used here.
export async function populate(db: Database): Promise<User> {
  const user: User = { id: randomUUID(), name: 'Marina Alves', role: 'manager' }
  const other = randomUUID()
  await db.collection('crm_users').insertMany([
    { _id: user.id, name: user.name, role: user.role, status: 'active' },
    { _id: other, name: 'Caio Lima', role: 'agent', status: 'active' }
  ])
  const now = Date.now()
  const examples: [string, string, string, string?, number?, Stage?][] = [
    ['Sofia Martins', 'Estúdio Sol', 'Kit Completo'],
    ['Renato Dias', 'Oficina Norte', 'Arte-Final para Designers'],
    ['Lucas Rocha', 'Papel & Cia', 'Kit Premium', 'Conferir edição do manual', 45, 'conversation'],
    ['Paula Reis', 'Vila Café', 'Empresarial'],
    ['Ana Ribeiro', 'Clínica Aurora', 'Kit Completo', 'Demonstrar a calculadora de lombada', -42, 'proposal'],
    [
      'Rafael Costa',
      'Oficina Horizonte',
      'Kit Premium',
      'Revisar a proposta dos kits',
      65,
      'negotiation'
    ],
    ['Bia Alves', 'Mercado Central', 'Kit Completo', 'Conferir o PDF com o designer', 125, 'proposal'],
    ['Bianca Lopes', 'Casa Ipê', 'Orientação geral', 'Entender a rotina da gráfica', 210, 'conversation'],
    ['Alex Moura', 'Construtora Vale', 'Suporte ao cliente', 'Retornar ligação', 330],
    ['Hugo Castro', 'Rede Oliva', 'Arte-Final para Designers', undefined, undefined, 'won'],
    ['Maria Gomes', 'Centro Sul', 'Kit Completo', undefined, undefined, 'lost'],
    ['Carlos Pires', 'Casa Rosa', 'Kit Premium', 'Agendar apresentação', 1520, 'conversation'],
    ['Letícia Paz', 'Hotel Lago', 'Arte-Final para Designers', 'Explicar a oficina', 1800, 'proposal']
  ]
  for (const [i, [name, company, subject, task, minutes, stage]] of examples.entries()) {
    const id = randomUUID()
    const assigned = !!(stage || task)
    const actor = i === 12 ? other : user.id
    const received = new Date(now - [4, 18, 31, 52, 90, 210, 270, 305, 390, 510, 1040, 1320, 1810][i] * 60000)
    const phone = '+55160000000' + String(i).padStart(2, '0')
    const email = 'contato' + i + '@example.invalid'
    const closed = stage === 'won' || stage === 'lost'
    if (assigned)
      await db.collection('crm_contacts').insertOne({
        _id: id,
        name,
        company,
        phone,
        email,
        version: 1
      })
    await db.collection('crm_entries').insertOne({
      _id: id,
      source_site: 'demo',
      source_form: 'contato',
      source_id: String(i),
      received_at: received,
      name,
      phone,
      email,
      subject,
      message: `Olá! Gostaria de conversar sobre ${subject} para a equipe da ${company}. Podemos agendar um horário?`,
      status: !assigned ? 'new' : closed ? 'closed' : task ? 'waiting' : 'active',
      owner_id: assigned ? actor : null,
      contact_id: assigned ? id : null,
      version: 1
    })
    await db.collection('crm_history').insertOne({
      _id: randomUUID(),
      entry_id: id,
      actor_id: null,
      kind: 'received',
      body: 'Pedido recebido pelo site',
      created_at: received
    })
    if (task) {
      await db.collection('crm_followups').insertOne({
        _id: randomUUID(),
        entry_id: id,
        due_at: new Date(now + minutes! * 60000),
        task,
        status: 'pending',
        finished_at: null
      })
      await db.collection('crm_history').insertOne({
        _id: randomUUID(),
        entry_id: id,
        actor_id: actor,
        kind: 'schedule',
        body: task,
        created_at: new Date(received.getTime() + 300000)
      })
    }
    if (stage)
      await db.collection('crm_deals').insertOne({
        _id: id,
        stage,
        solution: subject,
        cents: (380 + i * 140) * 100,
        reason: stage === 'lost' ? 'Projeto adiado' : null,
        closed_at: closed ? new Date(now) : null
      })
  }
  await db
    .collection('crm_forms_sync')
    .updateOne(
      { _id: 'main' },
      { $set: { last_import: new Date(now - 4 * 60000), last_check: new Date(now - 15 * 60000) } }
    )
  return user
}
