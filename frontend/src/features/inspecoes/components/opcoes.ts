import type { FiltroInspecao, SituacaoNaoConformidade } from './lógica/useInspecoes'

export const filtrosInspecao: { valor: FiltroInspecao; rotulo: string }[] = [
  { valor: 'TODAS', rotulo: 'Todas' },
  { valor: 'EM_ANDAMENTO', rotulo: 'Em andamento' },
  { valor: 'AGUARDANDO_VALIDACAO', rotulo: 'Aguardando validação' },
  { valor: 'CONCLUIDA', rotulo: 'Concluídas' },
  { valor: 'CANCELADA', rotulo: 'Canceladas' },
]

export const filtrosNaoConformidade: {
  valor: 'TODAS' | SituacaoNaoConformidade
  rotulo: string
}[] = [
  { valor: 'TODAS', rotulo: 'Todas' },
  { valor: 'NOVA', rotulo: 'Novas' },
  { valor: 'ATRIBUIDA', rotulo: 'Atribuídas' },
  { valor: 'EM_TRATAMENTO', rotulo: 'Em tratamento' },
  { valor: 'AGUARDANDO_VERIFICACAO', rotulo: 'Aguardando verificação' },
  { valor: 'RESOLVIDA', rotulo: 'Resolvidas' },
]
