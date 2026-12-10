import type { RepositorioInspecaoCampo } from '../domain/contratos'
import { estadoInicialCampo, type EstadoInspecaoCampo } from '../domain/dados'

export function criarEstadoInspecaoCampo(repositorio: RepositorioInspecaoCampo) {
  return {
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
