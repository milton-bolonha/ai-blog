import { databaseFailure } from '../server/db-failure.js'

export function describeInitFailure(error: unknown): string {
  const failure = databaseFailure(error)
  switch (failure.kind) {
    case 'tls_remote':
      return 'O servidor interrompeu a negociação TLS (alerta 80, InternalError). Confira o IP público autorizado no projeto Atlas, o estado do cluster e os endereços em Connect → Drivers.'
    case 'permission':
      return 'Permissão negada (' + failure.code + '). Confira o papel readWrite no banco exclusivo do CRM.'
    case 'credentials':
      return 'Falha de autenticação (' + failure.code + '). Confira o usuário de banco no projeto do cluster, a senha codificada na URI e authSource=admin.'
    case 'transaction':
      return 'Falha na transação. Confira o suporte a transações e o estado do replica set.'
    case 'validation':
      return 'Conflito de índice ou validação (' + failure.code + '). Revise o esquema sem apagar dados.'
    case 'dns':
      return 'Falha de DNS (' + failure.code + '). Confira a rede e os servidores informados pelo Atlas.'
    case 'tls_name':
      return 'TLS recusado por divergência entre o nome do servidor e o certificado. Confira os endereços em Connect → Drivers.'
    case 'tls_date':
      return 'Certificado TLS fora do período de validade (' + failure.code + '). Confira a validade do certificado e a data do sistema.'
    case 'tls_chain':
      return 'Cadeia de confiança TLS inválida. Confira os certificados confiáveis e se há inspeção TLS na rede.'
    case 'tls':
      return 'Falha na negociação TLS. Confira o endereço do cluster, a rede e os certificados. Mantenha a verificação ativa.'
    case 'network':
      return 'Falha de rede (' + failure.code + '). Confira conexão, firewall e IP autorizado no Atlas.'
    case 'server':
      return 'O MongoDB retornou o código ' + failure.code + '. Consulte a descrição desse código.'
    case 'selection':
      return 'Nenhum servidor disponível. Confira cluster ativo, IP permitido, rede e replicaSet.'
    default:
      return 'Falha sem código reconhecido. Confira a configuração e a disponibilidade do Atlas.'
  }
}
