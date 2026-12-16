export type PerguntaPublicacao = {
  id: string
  code: string
  description: string
  instruction?: string | null
  required: boolean
  allowsNotApplicable: boolean
  observationRequired: boolean
  evidenceRequired: boolean
}
export type GrupoPublicacao = { id: string; title: string; items: PerguntaPublicacao[] }
export type PublicacaoChecklist = {
  modelId: string
  versionId: string
  categoryId: string
  name: string
  groups: GrupoPublicacao[]
}
export type ResumoCatalogo = {
  publishedById?: string | null
  publishedAt?: string | null
  id: string
  modelId: string
  categoryId: string
  categoryName: string
  name: string
  number: number
  status: 'PUBLISHED' | 'ARCHIVED'
}
export type VersaoCatalogo = ResumoCatalogo & { groups: GrupoPublicacao[] }
export type RascunhoDefinicao = {
  id: string
  version: number
  definition: PublicacaoChecklist
  updatedAt: string
}
export type PaginaCatalogo = { itens: ResumoCatalogo[]; total: number; temProxima: boolean }
export type RepositorioCatalogo = {
  consultarRascunho(id: string, signal?: AbortSignal): Promise<RascunhoDefinicao>
  rascunhos(signal?: AbortSignal): Promise<RascunhoDefinicao[]>
  salvarRascunho(
    id: string,
    versao: number,
    definition: PublicacaoChecklist,
  ): Promise<RascunhoDefinicao>
  listar(
    busca: string,
    categoria: string,
    offset: number,
    signal?: AbortSignal,
  ): Promise<PaginaCatalogo>
  categorias(signal?: AbortSignal): Promise<{ id: string; nome: string }[]>
  consultar(id: string, signal?: AbortSignal): Promise<VersaoCatalogo>
  publicar(comando: PublicacaoChecklist): Promise<void>
}
