import type { Equipamento } from '../../../equipamentos/api/domain'
import type { Observacao } from '../../../indicadores/api/domain'
import type { NaoConformidade } from '../domain/dados'

export function criarRegistroHistoricoOcorrencias(
  listarEquipamentos: () => Equipamento[],
  registrarHistorico: (itens: Observacao[]) => void,
) {
  return (itens: NaoConformidade[]) => {
    const equipamentos = listarEquipamentos()
    registrarHistorico(
      itens.map((item) => {
        const equipamento = equipamentos.find((e) => e.id === item.equipamentoId)
        return {
          id: item.id,
          entidade: 'nc',
          equipamentoId: item.equipamentoId,
          frota: item.frota,
          categoria: equipamento?.categoria ?? 'Sem categoria',
          frente: equipamento?.frenteAtual ?? 'Sem frente',
          tipo: item.tipoDefeito,
          descricao: `${item.codigo}: ${item.item}`,
          situacao: item.situacao,
          inspetor:
            item.inspetorRelator ??
            item.historico.find((h) => h.evento.includes('registrada na inspeção'))?.ator ??
            'Não informado',
          equipamento: item.equipamento,
          responsavel: item.responsavel,
          criticidade: item.criticidade,
          acaoCorretiva: item.acaoCorretiva,
          prazo: item.prazo,
          inspecaoCodigo: item.inspecaoCodigo,
          destino: `/inspecoes?aba=nao-conformidades&ocorrencia=${encodeURIComponent(item.id)}`,
        } as const
      }),
    )
  }
}
