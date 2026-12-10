export type ItemChecklist = {
  grupo_id: string
  versao_id: string
  codigo: string
  descricao: string
  instrucao: string
  ordem: string
  obrigatorio: boolean
  permite_na: boolean
  exige_obs_nc: boolean
  exige_evidencia_nc: boolean
}

export type FormularioChecklist = {
  id: string
  codigo: string
  descricao: string
  instrucao: string
  obrigatorio: boolean
  permite_na: boolean
  exige_obs_nc: boolean
  exige_evidencia_nc: boolean
}

export type GrupoChecklist = {
  versao_id: string
  titulo: string
  ordem: string
}

export type EntradaEstritaChecklist = {
  id: string
}

export type CategoriaChecklist = {
  modelo_checklist_id: string
  categoria_id: string
}
