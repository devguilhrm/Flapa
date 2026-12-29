import type { RepositorioRegistrosRemovidos } from '../domain/repositorio'

// Preferência da consulta; não apaga inspeções, evidências nem histórico de NC.
const chave = 'flapa-registros-removidos-consulta-v1'
export const registrosRemovidosLocal: RepositorioRegistrosRemovidos = {
  listar() {
    const itens: unknown = JSON.parse(localStorage.getItem(chave) ?? '[]')
    if (
      !Array.isArray(itens) ||
      itens.some(
        (item) =>
          !item ||
          (item.tipo !== 'inspecao' && item.tipo !== 'nao-conformidade') ||
          typeof item.id !== 'string',
      )
    ) {
      throw new Error('Não foi possível ler as remoções desta consulta.')
    }
    return itens
  },
  salvar(itens) {
    localStorage.setItem(chave, JSON.stringify(itens))
  },
}
