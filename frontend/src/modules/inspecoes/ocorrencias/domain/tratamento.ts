import { rotulosNaoConformidade } from '../../registros/domain/consulta'
import type { AtualizacaoTratamento, NaoConformidade } from './dados'
export class ErroRegraTratamento extends Error {}
type Contexto = { agora: Date; ator: string }
function evento(texto: string, contexto: Contexto, indice = 0) {
  return {
    id: `${contexto.agora.getTime()}-${indice}`,
    quando: contexto.agora.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }),
    ator: contexto.ator,
    evento: texto,
  }
}
export function tratarOcorrencia(
  atual: NaoConformidade,
  atualizacao: AtualizacaoTratamento,
  contexto: Contexto,
): NaoConformidade {
  if (
    atual.verificacaoExigida &&
    atualizacao.situacao === 'RESOLVIDA' &&
    !atualizacao.correcaoVerificada
  )
    throw new ErroRegraTratamento(
      'Registre a verificação da correção antes de concluir esta não conformidade.',
    )
  const eventos: string[] = []
  if (atual.responsavel !== atualizacao.responsavel)
    eventos.push(`Responsável alterado para ${atualizacao.responsavel || 'não atribuído'}.`)
  if (atual.prazo !== atualizacao.prazo)
    eventos.push(`Prazo atualizado para ${atualizacao.prazo || 'não definido'}.`)
  if (atual.situacao !== atualizacao.situacao)
    eventos.push(`Situação alterada para ${rotulosNaoConformidade[atualizacao.situacao]}.`)
  if (atual.acaoCorretiva !== atualizacao.acaoCorretiva.trim())
    eventos.push('Ação corretiva registrada ou atualizada.')
  if (atual.evidenciaPosterior !== atualizacao.evidenciaPosterior.trim())
    eventos.push('Referência de evidência posterior atualizada.')
  if (!eventos.length) eventos.push('Tratamento revisado.')
  return {
    ...atual,
    ...atualizacao,
    acaoCorretiva: atualizacao.acaoCorretiva.trim(),
    evidenciaPosterior: atualizacao.evidenciaPosterior.trim(),
    historico: [
      ...atual.historico,
      ...eventos.map((texto, indice) => evento(texto, contexto, indice)),
    ],
  }
}
export function encaminharOcorrencia(atual: NaoConformidade, contexto: Contexto): NaoConformidade {
  if (atual.encaminhadaAutoridade) return atual
  const registro = evento('Encaminhamento registrado para a autoridade responsável.', contexto)
  return {
    ...atual,
    encaminhadaAutoridade: true,
    historico: [...atual.historico, { ...registro, id: String(contexto.agora.getTime()) }],
  }
}
