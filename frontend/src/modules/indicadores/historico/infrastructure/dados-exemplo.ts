import type { Evento } from '../domain/dados'
import linhas from './exemplos-visao-geral.json'

/** Cenários visuais isolados. Não são gravados no histórico operacional. */
export function carregarExemplosHistorico(agora = new Date()): Evento[] {
  const data = (dias: number) => {
    const d = new Date(agora)
    d.setDate(d.getDate() - dias)
    return d.toISOString()
  }
  return linhas.flatMap((l, i) => {
    const {
      frota,
      categoria,
      equipamento,
      frente,
      tipo,
      descricao,
      inspetor,
      responsavel,
      criticidade,
      situacao,
      acaoCorretiva,
      dias,
    } = l
    const comum = {
      equipamentoId: `exemplo-eq-${i}`,
      frota,
      categoria,
      equipamento,
      frente,
      tipo,
      descricao,
      inspetor,
      responsavel,
      criticidade,
      acaoCorretiva,
      prazo: 'Prazo definido na ordem de manutenção',
      inspecaoCodigo: `INS-EX-${String(i + 1).padStart(3, '0')}`,
      exemplo: true,
      destino: '',
    }
    const abertura: Evento = {
      ...comum,
      entidade: 'nc',
      id: `exemplo-nc-${i}`,
      quando: data(dias + 2),
      inicial: true,
      situacao: situacao === 'RESOLVIDA' ? 'EM_TRATAMENTO' : situacao,
    }
    const eventos: Evento[] = l.inativo ? [] : [abertura]
    if (situacao === 'RESOLVIDA')
      eventos.push({ ...abertura, inicial: false, quando: data(dias), situacao })
    if (l.inativo)
      eventos.push({
        ...comum,
        entidade: 'equipamento',
        id: `exemplo-eq-${i}`,
        quando: data(dias),
        inicial: true,
        situacao: 'INATIVO',
        descricao: l.motivoInatividade,
      })
    return eventos
  })
}
