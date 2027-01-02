import type { CollectionInfo, Db } from 'mongodb'
import { ConfigurationError, type Row } from './db.js'

// A coleção inicial do Data Explorer permanece intocada, fora do esquema do CRM.
export async function checkInitialCollection(
  db: Db,
  current: ReadonlyMap<string, CollectionInfo>,
  reserved: ReadonlySet<string>,
  marker: Row | null,
  confirmation?: string
) {
  const saved = marker?.initial_collection
  if (!marker && current.size && (!confirmation || current.size !== 1))
    throw new ConfigurationError(
      'Há coleções sem identificação do CRM. Escolha um banco vazio. Se criou apenas uma coleção vazia no Atlas, confirme com npm run db:init -- --preservar-vazia BANCO.COLECAO.'
    )
  if (saved === undefined && !confirmation) return

  // Na retomada só a exceção original é aceita. Nunca adote uma coleção posterior.
  const name = marker ? saved?.name : current.keys().next().value
  if (
    typeof name !== 'string' ||
    !/^[\p{L}\p{N}_-]+$/u.test(name) ||
    reserved.has(name) ||
    (confirmation !== undefined && confirmation !== db.databaseName + '.' + name)
  )
    throw new ConfigurationError(
      'Confirme o banco e a única coleção inicial (BANCO.COLECAO). Use um banco novo se o nome for reservado pelo CRM.'
    )

  const info = current.get(name)
  const uuid = info?.info?.uuid?.toString('hex')
  if (
    !uuid ||
    (marker && saved?.uuid !== uuid) ||
    info?.type !== 'collection' ||
    !info.options ||
    Object.keys(info.options).length
  )
    throw new ConfigurationError('A coleção inicial está ausente, foi substituída ou tem opções especiais.')

  const collection = db.collection(name)
  const indexes = await collection.listIndexes().toArray()
  if (
    indexes.length !== 1 ||
    indexes[0].name !== '_id_' ||
    indexes[0].key._id !== 1 ||
    Object.keys(indexes[0].key).length !== 1
  )
    throw new ConfigurationError('A coleção inicial precisa ter apenas o índice padrão _id_.')
  if ((await collection.findOne({}, { projection: { _id: 1 } })) !== null)
    throw new ConfigurationError('A coleção inicial contém documentos. Preserve-a e escolha um banco vazio.')
  return { name, uuid }
}
