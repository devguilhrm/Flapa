import type { Observacao } from '../../../indicadores/historico/domain/dados'
import type { RegistrarHistoricoEquipamentos } from '../domain/contratos'

export function criarObservadorHistoricoEquipamentos(
  registrar: (observacoes: Observacao[]) => void,
): RegistrarHistoricoEquipamentos {
  return (equipamentos, excluido) => {
    const estados = [
      ...equipamentos.map((item) => ({ item, situacao: item.ativo ? 'ATIVO' : 'INATIVO' })),
      ...(excluido ? [{ item: excluido, situacao: 'EXCLUIDO' }] : []),
    ]
    registrar(
      estados.map(({ item, situacao }) => ({
        id: item.id,
        entidade: 'equipamento',
        equipamentoId: item.id,
        frota: item.frota,
        categoria: item.categoria,
        frente: item.frenteAtual ?? 'Sem frente',
        tipo: '',
        descricao: `${item.fabricante} ${item.modelo}`,
        situacao,
        destino: '/equipamentos',
        cadastroJson: JSON.stringify({
          id: item.id,
          frota: item.frota,
          patrimonio: item.patrimonio,
          placa: item.placa,
          numeroSerie: item.numeroSerie,
          fabricante: item.fabricante,
          modelo: item.modelo,
          categoria: item.categoria,
          frenteAtual: item.frenteAtual,
          ativo: item.ativo,
          criadoEm: item.criadoEm,
        }),
      })),
    )
  }
}
