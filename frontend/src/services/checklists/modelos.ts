import { modelosChecklist } from '../../data/checklists'
import type { ModeloChecklist, RespostaChecklist } from '../../models/checklistsModel'
import { requisitarApi } from '../../lib/api'

// Representa um vínculo entre um modelo de checklist e uma categoria.
export type ChecklistCategoria = {
  id: string
  criado_em: string
  modelo_checklist_id: string
  categoria_id: string
}

// Estrutura retornada pela API quando a listagem é paginada.
type RespostaPaginada<T> = {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

type FormularioVersaoApi = {
  id: string
  nome: string
  tipo: string
  versao: number
  grupos: Array<{
    id: string
    titulo: string
    ordem: number
    itens: Array<{
      id: string
      codigo: string
      descricao: string
      instrucao: string
      obrigatorio: boolean
      permite_na: boolean
      exige_obs_nc: boolean
      exige_evidencia_nc: boolean
    }>
  }>
}

export const checklistService = {
  // ==========================================
  // CHECKLISTS LOCAIS (DADOS DEMONSTRATIVOS)
  // ==========================================

  listarModelos(): ModeloChecklist[] {
    return modelosChecklist.map((modelo) => ({
      ...modelo,
      grupos: modelo.grupos.map((grupo) => ({
        ...grupo,
        itens: grupo.itens.map((item) => ({ ...item })),
      })),
    }))
  },

  buscarModeloPorCategoria(categoria: string): ModeloChecklist | undefined {
    return this.listarModelos().find((modelo) => modelo.categoria === categoria)
  },

  async buscarFormularioVersao(versaoId: string, categoria: string): Promise<ModeloChecklist> {
    const formulario = await requisitarApi<FormularioVersaoApi>(
      `versoes-checklist/${versaoId}/formulario/`,
    )
    return {
      id: formulario.id,
      nome: formulario.nome,
      tipo: formulario.tipo,
      categoria,
      versao: formulario.versao,
      status: 'PUBLICADO',
      grupos: formulario.grupos.map((grupo) => ({
        id: grupo.id,
        titulo: grupo.titulo,
        itens: grupo.itens.map((item) => ({
          id: item.id,
          grupo_id: grupo.id,
          codigo: item.codigo,
          descricao: item.descricao,
          instrucao: item.instrucao,
          obrigatorio: item.obrigatorio,
          permiteNa: item.permite_na,
          exigeObservacaoNc: item.exige_obs_nc,
          exigeEvidenciaNc: item.exige_evidencia_nc,
        })),
      })),
    }
  },

  // ==========================================
  // API - CATEGORIAS DE CHECKLIST
  // ==========================================

  /**
   * Busca os vínculos de categorias com modelos de checklist na API.
   */
  async listarCategoriasChecklist(): Promise<ChecklistCategoria[]> {
    const resposta =
      await requisitarApi<RespostaPaginada<ChecklistCategoria>>('checklist-categorias/')

    return resposta.results
  },

  /**
   * Busca um vínculo específico pelo ID.
   */
  async buscarCategoriaChecklist(id: string): Promise<ChecklistCategoria> {
    return requisitarApi<ChecklistCategoria>(`checklist-categorias/${id}/`)
  },

  /**
   * Cria um vínculo entre modelo de checklist e categoria.
   */
  async cadastrarCategoriaChecklist(
    modeloChecklistId: string,
    categoriaId: string,
  ): Promise<ChecklistCategoria> {
    return requisitarApi<ChecklistCategoria>('checklist-categorias/', {
      method: 'POST',
      body: JSON.stringify({
        modelo_checklist_id: modeloChecklistId,
        categoria_id: categoriaId,
      }),
    })
  },

  /**
   * Exclui um vínculo de categoria com checklist.
   */
  async excluirCategoriaChecklist(id: string): Promise<void> {
    await requisitarApi<void>(`checklist-categorias/${id}/`, {
      method: 'DELETE',
    })
  },

  // ==========================================
  // RASCUNHOS LOCAIS
  // ==========================================

  salvarRascunho(
    modeloId: string,
    equipamentoId: string,
    respostas: Record<string, RespostaChecklist>,
  ): void {
    const chave = this.criarChaveRascunho(modeloId, equipamentoId)

    localStorage.setItem(chave, JSON.stringify(respostas))
  },

  buscarRascunho(modeloId: string, equipamentoId: string): Record<string, RespostaChecklist> {
    try {
      const dados = localStorage.getItem(this.criarChaveRascunho(modeloId, equipamentoId))

      if (!dados) return {}

      return JSON.parse(dados) as Record<string, RespostaChecklist>
    } catch {
      return {}
    }
  },

  excluirRascunho(modeloId: string, equipamentoId: string): void {
    localStorage.removeItem(this.criarChaveRascunho(modeloId, equipamentoId))
  },

  criarChaveRascunho(modeloId: string, equipamentoId: string): string {
    return `flapa-checklist-rascunho-${modeloId}-${equipamentoId}`
  },
}
