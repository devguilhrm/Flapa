export interface RepositorioModoChecklist {
  ler(): boolean
  salvar(modoLocal: boolean): void
}

export interface RepositorioInspecoesRascunho {
  listar(): Promise<Array<{ id: string; statusRevisao: string | null }>>
}
