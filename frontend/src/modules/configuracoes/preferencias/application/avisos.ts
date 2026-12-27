import type { RepositorioPreferenciasCentrais } from '../domain/contratos'
import { avisosPadrao } from '../domain/dados'
export function criarPreferenciasCentrais(repo: RepositorioPreferenciasCentrais) {
  return {
    obter: repo.obter,
    salvar: repo.salvar,
    restaurar: (version: number) => repo.salvar(version, avisosPadrao),
  }
}
