import type { DefinicaoCampo, EstadoInspecaoCampo } from '../../campo/domain/dados'
import type { InspecaoLista } from '../domain/dados'

/** Projeção de um preenchimento local do demo; não cria uma ordem no servidor. */
export function consultarRegistroCampo(
  estado: EstadoInspecaoCampo | null,
  definicao: DefinicaoCampo,
): InspecaoLista[] {
  if (!estado || estado.etapa === 'selecao' || estado.etapa === 'preparo') return []
  const equipamento = definicao.equipamentos.find((item) => item.id === estado.equipamentoId)
  if (!equipamento) return []
  const itens = definicao.grupos.flatMap((grupo) => grupo.itens)
  return [
    {
      id: estado.id ?? 'campo-local',
      codigo: estado.codigo ?? 'INS-0042',
      origem: 'CAMPO_DEMO',
      equipamento_id: equipamento.id,
      equipamento: {
        id: equipamento.id,
        frota: equipamento.id,
        categoria: equipamento.categoria,
        fabricante: '',
        modelo: equipamento.nome,
        frenteAtual: estado.frente,
        ativo: true,
      },
      titulo: 'Checklist pré-uso · demonstrativo local',
      responsavel: estado.autor?.nome ?? 'Marcos Oliveira (demonstração)',
      iniciadaEm: estado.iniciadaEm ?? 'Não disponível',
      situacao:
        estado.etapa === 'conclusao' && estado.confirmadoEm
          ? 'AGUARDANDO_VALIDACAO'
          : 'EM_ANDAMENTO',
      progresso: itens.length
        ? Math.round(
            (itens.filter((item) => estado.respostas[item.numero]).length / itens.length) * 100,
          )
        : 0,
    },
  ]
}
