import type { AberturaPendente, RepositorioAberturaPendente } from '../domain/abertura-avulsa'
import { executarExclusivoNoNavegador } from '../../../../lib/exclusao-local'

export const aberturaPendenteLocal: RepositorioAberturaPendente = {
  exclusivo: executarExclusivoNoNavegador,
  ler(chave) {
    const texto = localStorage.getItem(chave)
    if (!texto) return null
    const registro: unknown = JSON.parse(texto)
    if (
      typeof registro !== 'object' ||
      registro === null ||
      !('comando' in registro) ||
      typeof registro.comando !== 'object' ||
      registro.comando === null ||
      !('rejeitada' in registro) ||
      typeof registro.rejeitada !== 'boolean'
    )
      throw new Error(
        'A abertura preservada é inválida. Recupere o registro antes de iniciar outra inspeção.',
      )
    const comando = registro.comando as Record<string, unknown>
    if (
      !['id', 'revisaoId', 'equipamentoId', 'checklistVersionId'].every(
        (campo) => typeof comando[campo] === 'string' && comando[campo],
      )
    )
      throw new Error(
        'A identidade da abertura preservada é inválida. Recupere o registro antes de iniciar outra inspeção.',
      )
    return registro as AberturaPendente
  },
  guardar(chave, registro) {
    try {
      localStorage.setItem(chave, JSON.stringify(registro))
    } catch {
      throw new Error(
        'Não foi possível preservar a abertura no dispositivo. Verifique espaço e permissões antes de enviar.',
      )
    }
  },
  remover: (chave) => localStorage.removeItem(chave),
}
