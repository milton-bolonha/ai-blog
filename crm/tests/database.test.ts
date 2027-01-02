import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { ConfigurationError, connection, fromMongo, schemaVersion, type Row } from '../server/db.js'
import { collections, initialize } from '../server/schema.js'
import { localDatabase } from '../server/local-db.js'
import { manageUser } from '../server/admin.js'

test('a conexão exige o nome do banco no caminho da URI e TLS fora da réplica de testes', async () => {
  const secret = 'valor_secreto_de_teste'
  const host = 'mongodb+srv://operador:' + secret + '@cluster.example.test'
  const name = 'escola_crm'
  const valid = host + '/' + name + '?retryWrites=true&w=majority&authSource=admin'
  for (const uri of [
    '',
    'inválida-' + secret,
    host,
    host + '/',
    host + '/?authSource=admin',
    host + '/?dbName=' + name,
    host + '/outro/' + name,
    host + '/outro/../' + name,
    ...['admin', 'local', 'config', 'test', '$ne', 'nome.invalido', 'ab', 'a'.repeat(39)].map(
      (db) => host + '/' + db
    ),
    valid + '&tls=false',
    valid + '&tlsInsecure=true',
    valid + '&tlsAllowInvalidHostnames=true',
    valid + '&tlsAllowInvalidCertificates=true',
    valid + '&ssl=false',
    'mongodb://127.0.0.1:27017/' + name
  ]) {
    assert.throws(
      () => connection({ MONGODB_URI: uri, NODE_ENV: 'production' }),
      (error) => error instanceof ConfigurationError && !error.message.includes(secret)
    )
  }
  for (const uri of [
    valid,
    'mongodb://operador:p%40ss%2Fword@a.test:27017,b.test:27017/' + name + '?ssl=true&authSource=admin'
  ]) {
    const safe = connection({ MONGODB_URI: uri })
    assert.equal(safe.db.databaseName, name)
    assert.equal(safe.client.options.maxPoolSize, 5)
    await safe.client.close()
  }
})

test('db:init e administração em MongoDB temporário, sem conexão com serviços externos', async (t) => {
  const { raw, uri, close } = await localDatabase()
  t.after(close)
  const other = raw.client.db('outra_aplicacao')
  const db = raw.client.db('crm_cli')
  const target = new URL(uri)
  target.pathname = db.databaseName
  const project = randomUUID()
  const cwd = fileURLToPath(new URL('..', import.meta.url))
  const run = (script: 'init' | 'user' | 'check', args: string[] = [], address = target.href) => {
    // Exercise the exact root forwarding scripts under npm. Direct node --test
    // invocations still work without the npm CLI environment.
    const npm = process.env.npm_execpath
    const command = npm
      ? [npm, 'run', script === 'user' ? 'crm:user' : 'db:' + script, '--', ...args]
      : ['--import', 'tsx', 'scripts/' + script + '.ts', ...args]
    return promisify(execFile)(process.execPath, command, {
      cwd: npm ? fileURLToPath(new URL('../..', import.meta.url)) : cwd,
      timeout: 45000,
      env: {
        ...process.env,
        MONGODB_URI: address,
        NETLIFY: '',
        NODE_ENV: 'test',
        SITE_ID: project,
        CRM_SITE_ID: project
      }
    })
  }

  await t.test('não cria coleções por acidente nem assume uma base preexistente', async () => {
    await assert.rejects(run('check'), (error: Error & { stderr: string }) =>
      error.stderr.includes('CRM-D05') && !error.stderr.includes(target.href)
    )
    assert.equal((await db.listCollections().toArray()).length, 0)
    await assert.rejects(run('init', [], uri), (error: Error & { stderr: string }) =>
      error.stderr.includes('MONGODB_URI')
    )
    assert.equal((await raw.client.db('test').listCollections().toArray()).length, 0)
    const store = fromMongo(db)
    await assert.rejects(
      store.transaction(async () => assert.fail('sem inicialização')),
      /marcador esperado/
    )
    assert.equal((await db.listCollections().toArray()).length, 0)
    await other.collection('pedidos').insertOne({ ativo: true })
    await assert.rejects(initialize(other), /banco vazio/)
    await assert.rejects(initialize(other, 'outra_aplicacao.pedidos'), /contém documentos/)
    assert.equal((await other.listCollections().toArray()).length, 1)
    assert.equal(await other.collection('pedidos').countDocuments({ ativo: true }), 1)
  })

  await t.test('preserva apenas a coleção inicial vazia confirmada, inclusive na retomada', async () => {
    const initial = raw.client.db('crm_inicial')
    const uriWithCollection = new URL(uri)
    uriWithCollection.pathname = initial.databaseName
    const first = await initial.createCollection('inicio')
    const confirm = 'crm_inicial.inicio'
    await assert.rejects(initialize(initial), /preservar-vazia/)
    await assert.rejects(initialize(initial, 'outro.inicio'), /Confirme/)
    await assert.rejects(initialize(initial, 'crm_inicial.outra'), /Confirme/)
    assert.equal((await initial.listCollections().toArray()).length, 1)
    const result = await run('init', ['--preservar-vazia', confirm], uriWithCollection.href)
    assert.match(result.stdout, /CRM pronto em crm_inicial/)
    const control = initial.collection('crm_schema')
    const marker = await control.findOne({})
    assert.equal(marker?.initial_collection.name, 'inicio')
    await control.updateOne({}, { $set: { version: 0 } })
    assert.deepEqual(await initialize(initial), { version: schemaVersion, created: 0, indexes: 0 })
    assert.equal(await first.countDocuments(), 0)
    assert.equal((await first.listIndexes().toArray()).length, 1)
    await first.insertOne({ dado: true })
    await assert.rejects(initialize(initial), /contém documentos/)
    assert.equal(await first.countDocuments({ dado: true }), 1)
  })

  await t.test('recusa coleções reservadas, com índice adicional ou acompanhadas de outras', async () => {
    const initial = raw.client.db('crm_protegido')
    const first = await initial.createCollection('inicio')
    await first.createIndex({ codigo: 1 })
    await assert.rejects(initialize(initial, 'crm_protegido.inicio'), /índice padrão/)
    await initial.createCollection('outra')
    await assert.rejects(initialize(initial, 'crm_protegido.inicio'), /banco vazio/)
    assert.equal((await initial.listCollections().toArray()).length, 2)
    const reserved = raw.client.db('crm_reservado')
    await reserved.createCollection('crm_users')
    await assert.rejects(initialize(reserved, 'crm_reservado.crm_users'), /reservado/)
    assert.equal((await reserved.listCollections().toArray()).length, 1)
  })

  await t.test(
    'o comando cria tudo sem cadastrar pessoas, e a segunda execução preserva o estado',
    async () => {
      const first = await run('init')
      assert.match(first.stdout, /CRM pronto em crm_cli/)
      assert.equal((await db.listCollections().toArray()).length, collections.length + 1)
      for (const spec of collections) {
        const collection = db.collection(spec.name)
        const existing = await collection.listIndexes().toArray()
        assert.equal(existing.length, (spec.indexes?.length ?? 0) + 1)
        assert.equal(await collection.countDocuments(), spec.name === 'crm_forms_sync' ? 1 : 0)
      }
      await db
        .collection<Row>('crm_forms_sync')
        .updateOne({ _id: 'main' }, { $set: { paused: true, next_page: 3 } })
      const second = await run('init')
      assert.match(second.stdout, /aplicação: 0.*índices: 0/)
      assert.equal(await db.collection('crm_forms_sync').countDocuments({ paused: true, next_page: 3 }), 1)
      await assert.rejects(db.collection('crm_users').insertOne({ name: 'Perfil incompleto' }), { code: 121 })
    }
  )

  await t.test('aprovação do gestor funciona e a repetição do init mantém a equipe', async () => {
    const identity = randomUUID()
    const created = await run('user', ['create', identity, 'manager', 'Gestão do teste', 'operador-1'])
    assert.match(created.stdout, /Código único/)
    const user = await db.collection<Row>('crm_users').findOne({ identity_id: identity })
    assert.ok(user)
    assert.equal(user.status, 'pending')
    assert.equal(user.name, 'Gestão do teste')
    const approvals = db.collection('crm_enrollments')
    const before = await approvals.findOne({})
    const checked = await run('check')
    assert.match(checked.stdout, /vínculo com o projeto confirmados/)
    assert.ok(!checked.stdout.includes(target.href))
    assert.deepEqual(await approvals.findOne({}), before)
    await assert.rejects(fromMongo(db, 'outro-projeto').ready(), (error) =>
      error instanceof ConfigurationError && error.issue === 'project'
    )
    await assert.rejects(
      manageUser(fromMongo(db), 'outro-projeto', ['create', randomUUID(), 'agent', 'Teste', 'admin']),
      /outro projeto/
    )
    assert.ok(created.stdout.includes(user._id))
    assert.deepEqual(await initialize(db), { version: schemaVersion, created: 0, indexes: 0 })
    assert.equal(await db.collection('crm_users').countDocuments(), 1)
    assert.equal(await raw.collection('crm_users').countDocuments(), 0)
    assert.equal(await db.collection('crm_enrollments').countDocuments(), 1)
    await run('user', ['revoke', user._id, 'operador-1'])
    assert.equal(await db.collection('crm_enrollments').countDocuments(), 0)
  })

  await t.test('retoma implantação incompleta e recusa versão futura e índices incompatíveis', async () => {
    const marker = db.collection('crm_schema')
    await marker.updateOne({}, { $set: { version: 0 } })
    await db.collection('crm_entries').dropIndex('crm_entries_source')
    assert.deepEqual(await initialize(db), { version: schemaVersion, created: 0, indexes: 1 })
    await marker.updateOne({}, { $set: { version: 99 } })
    await assert.rejects(initialize(db), /crm_schema/)
    await assert.rejects(fromMongo(db).ready(), /marcador esperado/)
    await marker.updateOne({}, { $set: { version: schemaVersion } })
    const target = db.collection('crm_commands')
    await target.dropIndex('crm_command_expiry')
    await target.createIndex({ expires_at: 1 }, { name: 'crm_command_expiry', expireAfterSeconds: 3600 })
    await assert.rejects(initialize(db), /crm_commands/)
  })

  await t.test('a saída de falha não inclui URI, credenciais nem detalhes do driver', async () => {
    const secret = 'segredo_sintetico'
    await assert.rejects(
      run('init', [], 'mongodb://user:' + secret + '@!invalid!:::/crm_cli'),
      (error: Error & { stderr: string; stdout: string }) =>
        !!error.stderr &&
        ![secret, 'mongodb://', 'MongoParseError'].some((part) =>
          (error.stdout + error.stderr).includes(part)
        )
    )
  })
})
