export function criarPreferenciaTema(repositorio: {
  ler(): boolean
  salvar(escuro: boolean): void
}) {
  return {
    carregar: () => repositorio.ler(),
    salvar: (escuro: boolean) => repositorio.salvar(escuro),
  }
}
