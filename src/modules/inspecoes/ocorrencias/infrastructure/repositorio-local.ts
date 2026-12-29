import type { RepositorioOcorrencias } from '../domain/contratos'
import type { NaoConformidade } from '../domain/dados'
import { naoConformidadesIniciais } from './exemplos'
const chave = 'flapa-ocorrencias-v1'
export const repositorioOcorrenciasLocal: RepositorioOcorrencias = {
  ler() {
    const salvo = localStorage.getItem(chave)
    if (!salvo) return structuredClone(naoConformidadesIniciais)
    const itens: unknown = JSON.parse(salvo)
    if (!Array.isArray(itens)) throw new Error('Não foi possível ler as ocorrências locais.')
    return itens as NaoConformidade[]
  },
  salvar(itens) {
    localStorage.setItem(chave, JSON.stringify(itens))
  },
}
