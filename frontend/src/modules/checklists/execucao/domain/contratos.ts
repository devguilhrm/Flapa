export interface RepositorioModoChecklist {
  ler(): boolean
  salvar(modoLocal: boolean): void
}

export interface RepositorioInspecoesRascunho {
  listar(frenteId: string): Promise<Array<{ id: string; statusRevisao: string | null }>>
}
