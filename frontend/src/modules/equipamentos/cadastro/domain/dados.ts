export const disponibilidades = { AVAILABLE: 'Disponível', MAINTENANCE: 'Em manutenção' }
export const situacoesOperacionais = { STOPPED: 'Parado', OPERATING: 'Operando' }
export type Disponibilidade = keyof typeof disponibilidades
export type Operacao = keyof typeof situacoesOperacionais

export type Equipamento = {
  id: string
  versao?: number

  // O cadastro local guarda os nomes; referências HTTP são opcionais até a integração.
  modelo_id?: string | null
  fabricante_id?: string | null
  categoria_id?: string | null
  frente_atual_id?: string | null
  frota: string
  anoFabricacao?: string | null
  codigoInterno?: string | null
  patrimonio?: string | null
  placa?: string | null
  numero_serie?: string | null
  qr_token?: string | null
  numeroSerie?: string | null
  fabricante: string
  modelo: string
  categoria: string
  frenteAtual?: string | null
  // ISO 8601. Ausente nos cadastros antigos cuja data original não é conhecida.
  criadoEm?: string
  entradaFrotaEm?: string
  entradaFrotaDemonstrativa?: boolean
  ativo: boolean
  disponibilidade?: Disponibilidade | null
  operacao?: Operacao | null
}
