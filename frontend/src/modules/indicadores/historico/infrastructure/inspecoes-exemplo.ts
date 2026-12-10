import linhas from './exemplos-inspecoes.json'
import type { RegistroHome } from '../../../../features/home/homeDados'

/** Mesma origem alimenta distribuição, conclusões diárias e detalhamento. */
export function carregarInspecoesExemplo(agora = new Date()): RegistroHome[] {
  return linhas.map((linha) => {
    const inicio = new Date(agora)
    inicio.setDate(inicio.getDate() - linha.dias)
    const concluida = linha.situacao === 'CONCLUIDA'
    return {
      ...linha,
      situacao: linha.situacao as RegistroHome['situacao'],
      equipamento_id: linha.equipamentoId,
      inicio,
      conclusao: concluida ? new Date(inicio) : undefined,
      progresso: concluida ? 100 : linha.situacao === 'EM_ANDAMENTO' ? 45 : 0,
      destino: '',
      exemplo: true,
      respostasConcluidas: concluida
        ? { conforme: linha.conforme, nc: linha.nc }
        : { conforme: 0, nc: 0 },
    }
  })
}
