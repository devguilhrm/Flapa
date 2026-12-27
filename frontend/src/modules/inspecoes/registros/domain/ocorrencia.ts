import type { NaoConformidade } from '../../ocorrencias/domain/dados'
export type OcorrenciaInspecao = Pick<
  NaoConformidade,
  | 'id'
  | 'codigo'
  | 'equipamentoId'
  | 'frota'
  | 'equipamento'
  | 'item'
  | 'tipoDefeito'
  | 'responsavel'
  | 'prazo'
  | 'central'
> & {
  categoria?: string
  criticidade: NaoConformidade['criticidade'] | 'NAO_CLASSIFICADA'
  situacao: NaoConformidade['situacao'] | 'SEM_NC'
  naoConformidadeId?: string
  ordemId?: string
  revisaoId?: string
}
