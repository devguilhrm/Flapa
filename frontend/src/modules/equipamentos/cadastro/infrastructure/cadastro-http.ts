import { requisitarApi, requisitarPaginaApi } from '../../../../lib/api'
import type {
  ComandoCadastroEquipamento,
  ReferenciaFrota,
  RepositorioCadastroCentral,
} from '../domain/cadastro-central'
import type { Disponibilidade, Equipamento, Operacao } from '../domain/dados'

type EquipamentoDto = {
  id: string
  fleetNumber: string
  modelId: string
  modelName: string
  categoryId: string
  categoryName: string
  manufacturerId: string
  manufacturerName: string
  workFrontId: string
  workFrontName: string
  active: boolean
  version: number
  assetNumber: string | null
  licensePlate: string | null
  serialNumber: string | null
  manufactureYear?: number | null
  internalCode?: string | null
  qrToken: string | null
  availability?: Disponibilidade | null
  operation?: Operacao | null
}
type ReferenciaDto = { id: string; name: string; manufacturerId?: string; categoryId?: string }
function converter(item: EquipamentoDto): Equipamento {
  return {
    id: item.id,
    frota: item.fleetNumber,
    modelo_id: item.modelId,
    fabricante_id: item.manufacturerId,
    categoria_id: item.categoryId,
    modelo: item.modelName,
    categoria: item.categoryName,
    fabricante: item.manufacturerName,
    frente_atual_id: item.workFrontId,
    frenteAtual: item.workFrontName,
    ativo: item.active,
    versao: item.version,
    patrimonio: item.assetNumber,
    placa: item.licensePlate,
    numeroSerie: item.serialNumber,
    numero_serie: item.serialNumber,
    qr_token: item.qrToken,
    anoFabricacao: item.manufactureYear?.toString(),
    codigoInterno: item.internalCode,
    disponibilidade: item.availability,
    operacao: item.operation,
  }
}
function corpo(comando: ComandoCadastroEquipamento) {
  return {
    id: comando.id,
    modelId: comando.modeloId,
    workFrontId: comando.frenteId,
    fleetNumber: comando.frota,
    expectedVersion: comando.versao,
    identification: {
      manufactureYear: comando.anoFabricacao ? Number(comando.anoFabricacao) : null,
      internalCode: comando.codigoInterno,
      assetNumber: comando.patrimonio,
      licensePlate: comando.placa,
      serialNumber: comando.numeroSerie,
      qrToken: comando.qrToken,
    },
  }
}
async function referencias(caminho: string, signal?: AbortSignal): Promise<ReferenciaFrota[]> {
  const itens: ReferenciaFrota[] = []
  for (let offset = 0; ; offset += 100) {
    const pagina = await requisitarApi<ReferenciaDto[]>(
      `${caminho}${caminho.includes('?') ? '&' : '?'}limit=100&offset=${offset}`,
      { signal },
    )
    itens.push(
      ...pagina.map((item) => ({
        id: item.id,
        nome: item.name,
        fabricanteId: item.manufacturerId,
        categoriaId: item.categoryId,
      })),
    )
    if (pagina.length < 100) return itens
  }
}
export const repositorioCadastroHttp: RepositorioCadastroCentral = {
  consultarMedidores: (id, signal) =>
    requisitarApi(`catalog/models/${encodeURIComponent(id)}/meter-policy`, { signal }),
  salvarMedidores: (id, comando) =>
    requisitarApi(`catalog/models/${encodeURIComponent(id)}/meter-policy`, {
      method: 'POST',
      body: JSON.stringify(comando),
    }),
  async historico(id, signal) {
    const alvo = `catalog/equipment/${encodeURIComponent(id)}`
    const [lotacoes, eventos] = await Promise.all([
      requisitarApi<
        { id: string; workFrontId: string; startedAt: string; endedAt: string | null }[]
      >(`${alvo}/allocations`, { signal }),
      requisitarApi<
        {
          actorId: string
          action: string
          reason: string | null
          version: number
          occurredAt: string
          availability?: Disponibilidade | null
          operation?: Operacao | null
        }[]
      >(`${alvo}/history`, { signal }),
    ])
    return {
      lotacoes: lotacoes.map((item) => ({
        id: item.id,
        frenteId: item.workFrontId,
        inicio: item.startedAt,
        fim: item.endedAt,
      })),
      eventos: eventos.map((item) => ({
        atorId: item.actorId,
        acao: item.action,
        motivo: item.reason,
        versao: item.version,
        ocorridoEm: item.occurredAt,
        disponibilidade: item.availability,
        operacao: item.operation,
      })),
    }
  },
  async cadastrarReferencia(tipo, id, nome, fabricanteId, categoriaId) {
    await requisitarApi(`catalog/${tipo}`, {
      method: 'POST',
      body: JSON.stringify({
        id,
        name: nome,
        manufacturerId: fabricanteId,
        categoryId: categoriaId,
      }),
    })
  },
  async listar(frenteId, signal, consulta = {}) {
    const itens: Equipamento[] = []
    let offset = 0
    for (;;) {
      const pagina = await requisitarPaginaApi<EquipamentoDto>(
        `catalog/equipment?${new URLSearchParams({ ...consulta, workFrontId: frenteId, includeInactive: 'true', limit: '100', offset: String(offset) })}`,
        { signal },
      )
      itens.push(...pagina.itens.map(converter))
      if (!pagina.temProxima) return itens
      if (!pagina.itens.length)
        throw new Error('A paginação da frota não avançou. Tente consultar novamente.')
      offset += pagina.itens.length
    }
  },
  async referencias(signal) {
    const [fabricantes, categorias, modelos, frentes] = await Promise.all([
      referencias('catalog/equipment/references/manufacturers', signal),
      referencias('catalog/equipment/references/categories', signal),
      referencias('catalog/equipment/references/models', signal),
      requisitarApi<ReferenciaDto[]>('catalog/work-fronts', { signal }).then((itens) =>
        itens.map((item) => ({ id: item.id, nome: item.name })),
      ),
    ])
    return { fabricantes, categorias, modelos, frentes }
  },
  async criar(comando) {
    await requisitarApi('catalog/equipment', {
      method: 'POST',
      body: JSON.stringify(corpo(comando)),
    })
  },
  async editar(comando) {
    await requisitarApi(`catalog/equipment/${comando.id}/edit`, {
      method: 'POST',
      body: JSON.stringify(corpo(comando)),
    })
  },
  async transferir(id, versao, frenteId, motivo) {
    await requisitarApi(`catalog/equipment/${id}/transfer`, {
      method: 'POST',
      body: JSON.stringify({ expectedVersion: versao, workFrontId: frenteId, reason: motivo }),
    })
  },
  async situacao(id, versao, ativo, motivo) {
    await requisitarApi(`catalog/equipment/${id}/${ativo ? 'reactivate' : 'deactivate'}`, {
      method: 'POST',
      body: JSON.stringify({ expectedVersion: versao, reason: motivo }),
    })
  },
  async declararEstado(id, comando) {
    await requisitarApi(`catalog/equipment/${id}/operational-state`, {
      method: 'POST',
      body: JSON.stringify(comando),
    })
  },
}
