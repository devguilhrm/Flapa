import { setorNaoInformado, type FiltrosEquipamentos } from '../../../domain/filtros'
import type { ReferenciasFrota } from '../../../domain/cadastro-central'

export const camposIdentificacao = [
  { campo: 'frota', rotulo: 'Frota', todos: 'Todas as frotas' },
  { campo: 'placa', rotulo: 'Placa', todos: 'Todas as placas' },
  { campo: 'finalPlaca', rotulo: 'Final de placa', todos: 'Todos os finais' },
  { campo: 'patrimonio', rotulo: 'Patrimônio', todos: 'Todos os patrimônios' },
] as const

export const camposCaracteristicas = [
  { campo: 'fabricante', rotulo: 'Fabricante', todos: 'Todos os fabricantes' },
  { campo: 'modelo', rotulo: 'Modelo', todos: 'Todos os modelos' },
  { campo: 'categoria', rotulo: 'Categoria', todos: 'Todas as categorias' },
] as const

export const camposSelecao = [
  ...camposIdentificacao,
  ...camposCaracteristicas,
  { campo: 'setor', rotulo: 'Setor / frente atual', todos: 'Todos os setores / frentes' },
] as const

export type CampoSelecao = (typeof camposSelecao)[number]['campo']
export type FiltroAplicado = { campo: keyof FiltrosEquipamentos | 'periodo'; rotulo: string }

export function resumirFiltros(
  filtros: FiltrosEquipamentos,
  referencias?: ReferenciasFrota,
): FiltroAplicado[] {
  const itens: FiltroAplicado[] = camposSelecao
    .filter(({ campo }) => filtros[campo])
    .map(({ campo, rotulo }) => ({
      campo,
      rotulo: `${rotulo}: ${filtros[campo] === setorNaoInformado ? 'Sem setor / frente' : referencias && ['modelo', 'fabricante', 'categoria'].includes(campo) ? ([...referencias.modelos, ...referencias.fabricantes, ...referencias.categorias].find((item) => item.id === filtros[campo])?.nome ?? filtros[campo]) : filtros[campo]}`,
    }))
  if (filtros.situacao !== 'todos')
    itens.push({
      campo: 'situacao',
      rotulo: `Situação: ${filtros.situacao === 'ativos' ? 'Ativos' : 'Inativos'}`,
    })
  const data = (valor: string) => valor.split('-').reverse().join('/')
  if (filtros.inicio || filtros.fim)
    itens.push({
      campo: 'periodo',
      rotulo: `Eventos: ${filtros.inicio ? `de ${data(filtros.inicio)}` : ''}${filtros.inicio && filtros.fim ? ' ' : ''}${filtros.fim ? `até ${data(filtros.fim)}` : ''}`,
    })
  return itens
}
