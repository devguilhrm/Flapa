import type { RegistroRemovido, RepositorioRegistrosRemovidos } from '../domain/repositorio'

export function criarRemocaoDaConsulta(repositorio: RepositorioRegistrosRemovidos) {
  const corresponde = (a: RegistroRemovido, b: RegistroRemovido) =>
    a.tipo === b.tipo && a.id === b.id
  return {
    listar: () => repositorio.listar(),
    restaurarTodos() {
      repositorio.salvar([])
      return []
    },
    remover(registro: RegistroRemovido) {
      const itens = repositorio.listar()
      const proximos = itens.some((item) => corresponde(item, registro))
        ? itens
        : [...itens, registro]
      repositorio.salvar(proximos)
      return proximos
    },
    restaurar(registro: RegistroRemovido) {
      const proximos = repositorio.listar().filter((item) => !corresponde(item, registro))
      repositorio.salvar(proximos)
      return proximos
    },
  }
}
