import { requisitarPaginaApi } from '../../../../../lib/api'
import type { RepositorioInspecoesRascunho } from '../../domain/contratos'

type InspecaoApi = { id: string; status: string; context: { revisionStatus: string | null } }

export const repositorioInspecoesRascunhoHttp: RepositorioInspecoesRascunho = {
  async listar(frenteId) {
    const itens: { id: string; statusRevisao: string | null }[] = []
    for (let offset = 0; ; ) {
      const pagina = await requisitarPaginaApi<InspecaoApi>(
        `service-orders?${new URLSearchParams({ workFrontId: frenteId, limit: '100', offset: String(offset) })}`,
      )
      itens.push(
        ...pagina.itens.map((item) => ({
          id: item.id,
          statusRevisao:
            item.status === 'CANCELLED'
              ? 'CANCELADA'
              : item.context.revisionStatus === 'DRAFT'
                ? 'RASCUNHO'
                : item.context.revisionStatus,
        })),
      )
      if (!pagina.temProxima) return itens
      if (!pagina.itens.length)
        throw new Error('A paginação das inspeções não avançou. Atualize a consulta.')
      offset += pagina.itens.length
    }
  },
}
