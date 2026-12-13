import { requisitarPaginaApi } from '../../../../lib/api'
import type { RepositorioConsultaInspecoes } from '../domain/contratos'
import type { ConsultaInspecoesCentral } from '../domain/dados'
import { converterOrdem, type OrdemDto } from './api/ordem'

export const consultaInspecoesHttp: RepositorioConsultaInspecoes = {
  async listar(frenteId, signal) {
    const resultado: ConsultaInspecoesCentral = { equipamentos: [], inspecoes: [] }
    for (let offset = 0; ; ) {
      const pagina = await requisitarPaginaApi<OrdemDto>(
        `service-orders?${new URLSearchParams({ workFrontId: frenteId, limit: '100', offset: String(offset) })}`,
        { signal },
      )
      for (const item of pagina.itens) {
        const { equipamento, inspecao } = converterOrdem(item)
        resultado.equipamentos.push(equipamento)
        resultado.inspecoes.push(inspecao)
      }
      if (!pagina.temProxima) return resultado
      if (!pagina.itens.length)
        throw new Error('A paginação de inspeções não avançou. Atualize a consulta.')
      offset += pagina.itens.length
    }
  },
}
