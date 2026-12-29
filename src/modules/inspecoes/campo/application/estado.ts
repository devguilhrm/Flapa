import type { RepositorioInspecaoCampo } from '../domain/contratos'
import type { EstadoInspecaoCampo, GrupoCampo } from '../domain/dados'
import { pendenciasCampo } from '../domain/regras'

export function criarEstadoInspecaoCampo(
  repositorio: RepositorioInspecaoCampo,
  estadoInicialCampo: () => EstadoInspecaoCampo,
  grupos: GrupoCampo[],
) {
  return {
    consultar(): EstadoInspecaoCampo | null {
      return repositorio.existe() ? this.carregar() : null
    },
    pendencias: (estado: EstadoInspecaoCampo) => pendenciasCampo(estado, grupos),
    existe: () => repositorio.existe(),
    carregar(): EstadoInspecaoCampo {
      try {
        const dados = repositorio.ler()
        if (dados?.etapa && dados.respostas && dados.ocorrencias)
          return { ...estadoInicialCampo(), ...dados }
      } catch {
        /* Um registro local inválido usa o estado inicial. */
      }
      return estadoInicialCampo()
    },
    salvar: (estado: EstadoInspecaoCampo) => repositorio.salvar(estado),
  }
}
