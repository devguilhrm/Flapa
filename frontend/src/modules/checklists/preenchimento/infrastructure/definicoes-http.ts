import { requisitarApi } from '../../../../lib/api'
import type { ChecklistCategoria } from '../domain/categoria'
import type { ModeloChecklist } from '../domain/dados'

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

export const definicoesChecklistHttp = {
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
  async listarCategoriasChecklist(): Promise<ChecklistCategoria[]> {
    const resposta =
      await requisitarApi<RespostaPaginada<ChecklistCategoria>>('checklist-categorias/')

    return resposta.results
  },
  async buscarCategoriaChecklist(id: string): Promise<ChecklistCategoria> {
    return requisitarApi<ChecklistCategoria>(`checklist-categorias/${id}/`)
  },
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
  async excluirCategoriaChecklist(id: string): Promise<void> {
    await requisitarApi<void>(`checklist-categorias/${id}/`, {
      method: 'DELETE',
    })
  },
}
