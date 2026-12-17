import type { Disponibilidade, Equipamento, Operacao } from './dados'

export type DeclaracaoOperacional = { expectedVersion: number; reason: string } & (
  | { availability: Disponibilidade; operation?: never }
  | { operation: Operacao; availability?: never }
)

export type ReferenciaFrota = {
  id: string
  nome: string
  fabricanteId?: string
  categoriaId?: string
}
export type ReferenciasFrota = {
  fabricantes: ReferenciaFrota[]
  categorias: ReferenciaFrota[]
  modelos: ReferenciaFrota[]
  frentes: ReferenciaFrota[]
}
export type ComandoCadastroEquipamento = {
  id: string
  modeloId: string
  frenteId: string
  frota: string
  versao?: number
  anoFabricacao?: string | null
  codigoInterno?: string | null
  patrimonio?: string | null
  placa?: string | null
  numeroSerie?: string | null
  qrToken?: string | null
}
export type RepositorioCadastroCentral = {
  consultarMedidores: (
    modeloId: string,
    signal?: AbortSignal,
  ) => Promise<import('./medidores').ConfiguracaoMedidores>
  salvarMedidores: (
    modeloId: string,
    comando: import('./medidores').ComandoMedidores,
  ) => Promise<import('./medidores').ConfiguracaoMedidores>
  cadastrarReferencia: (
    tipo: 'manufacturers' | 'categories' | 'models',
    id: string,
    nome: string,
    fabricanteId?: string,
    categoriaId?: string,
  ) => Promise<void>
  historico: (id: string, signal?: AbortSignal) => Promise<HistoricoCadastro>
  listar: (
    frenteId: string,
    signal?: AbortSignal,
    consulta?: ConsultaFrota,
  ) => Promise<Equipamento[]>
  referencias: (signal?: AbortSignal) => Promise<ReferenciasFrota>
  criar: (comando: ComandoCadastroEquipamento) => Promise<void>
  editar: (comando: ComandoCadastroEquipamento) => Promise<void>
  transferir: (id: string, versao: number, frenteId: string, motivo: string) => Promise<void>
  situacao: (id: string, versao: number, ativo: boolean, motivo: string) => Promise<void>
  declararEstado: (id: string, comando: DeclaracaoOperacional) => Promise<void>
}

export type ConsultaFrota = {
  q?: string
  fleetNumber?: string
  licensePlate?: string
  plateEnding?: string
  assetNumber?: string
  modelId?: string
  manufacturerId?: string
  categoryId?: string
  active?: string
}

export type HistoricoCadastro = {
  lotacoes: { id: string; frenteId: string; inicio: string; fim: string | null }[]
  eventos: {
    atorId: string
    acao: string
    motivo: string | null
    versao: number
    ocorridoEm: string
    disponibilidade?: Disponibilidade | null
    operacao?: Operacao | null
  }[]
}
