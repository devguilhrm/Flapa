import type { Evento, FiltroHistorico, Observacao, RepositorioHistorico } from '../domain/dados'
import { consultarEventos, registrarObservacoes } from '../domain/regras'

export function criarHistorico(repositorio: RepositorioHistorico) {
  return {
    registrar(observacoes: Observacao[], agora = new Date()) {
      const anteriores = repositorio.ler()
      const eventos = registrarObservacoes(anteriores, observacoes, agora)
      if (
        eventos.length !== anteriores.length ||
        eventos.some((evento, indice) => evento !== anteriores[indice])
      )
        repositorio.salvar(eventos)
    },
    listar: () => repositorio.ler(),
    consultar: (filtro: FiltroHistorico, exemplos: Evento[] = []) =>
      consultarEventos([...repositorio.ler(), ...exemplos], filtro),
  }
}
