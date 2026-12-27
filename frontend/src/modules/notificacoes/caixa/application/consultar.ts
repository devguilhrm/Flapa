import type { ConsultaAvisos, RepositorioAvisos } from '../domain/dados'
export function criarCaixaAvisos(
  repo: RepositorioAvisos,
  contexto: () => { frenteId?: string } | null,
) {
  function frente() {
    const id = contexto()?.frenteId
    if (!id) throw new Error('Selecione uma frente operacional.')
    return id
  }
  return {
    listar: (consulta: ConsultaAvisos, signal?: AbortSignal) =>
      repo.listar(frente(), consulta, signal),
    async naoLidas(signal?: AbortSignal) {
      return (await repo.listar(frente(), { unread: 'true' }, signal)).total
    },
    ler: repo.ler,
    resumo: (signal?: AbortSignal) => repo.resumo(frente(), signal),
  }
}
