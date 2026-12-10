export type Observacao = {
  id: string
  entidade: 'equipamento' | 'nc'
  equipamentoId: string
  frota: string
  categoria: string
  frente: string
  tipo: string
  descricao: string
  situacao: string
  destino: string
  inspetor?: string
  equipamento?: string
  responsavel?: string
  criticidade?: string
  acaoCorretiva?: string
  prazo?: string
  inspecaoCodigo?: string
  exemplo?: boolean
  cadastroJson?: string
}
export type Evento = Observacao & { quando: string; inicial: boolean }
export interface RepositorioHistorico {
  ler(): Evento[]
  salvar(eventos: Evento[]): void
}
export type FiltroHistorico = {
  inicio: string
  fim: string
  frente: string
  equipamentoId: string
  categoria: string
  tipo: string
}
export const diaBrasil = (data: Date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(data)
