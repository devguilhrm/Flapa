export type EtapaInspecao =
  | 'selecao'
  | 'preparo'
  | 'checklist'
  | 'ocorrencia'
  | 'revisao'
  | 'conclusao'
export type CondicaoCampo = 'conforme' | 'nao-conforme' | 'na'

export type ItemCampo = { numero: number; titulo: string; instrucao: string }
export type GrupoCampo = { id: string; titulo: string; itens: ItemCampo[] }

export const gruposCampo: GrupoCampo[] = [
  {
    id: 'seguranca',
    titulo: 'Segurança',
    itens: [
      {
        numero: 1,
        titulo: 'Cinto de segurança',
        instrucao: 'Verifique a condição e o funcionamento do cinto.',
      },
      {
        numero: 2,
        titulo: 'Extintor',
        instrucao: 'Verifique a presença e a condição do extintor.',
      },
      {
        numero: 3,
        titulo: 'Alarme de ré',
        instrucao: 'Verifique se o alarme emite som durante a manobra.',
      },
    ],
  },
  {
    id: 'hidraulico',
    titulo: 'Hidráulico',
    itens: [4, 5, 6].map((numero) => ({
      numero,
      titulo: 'Verificação do componente',
      instrucao: 'Consulte o critério de inspeção do componente.',
    })),
  },
  {
    id: 'mecanico',
    titulo: 'Mecânico',
    itens: [7, 8, 9].map((numero) => ({
      numero,
      titulo: 'Verificação do componente',
      instrucao: 'Consulte o critério de inspeção do componente.',
    })),
  },
  {
    id: 'eletrico',
    titulo: 'Elétrico',
    itens: [10, 11, 12].map((numero) => ({
      numero,
      titulo: 'Verificação do componente',
      instrucao: 'Consulte o critério de inspeção do componente.',
    })),
  },
]

export const equipamentosCampo = [
  {
    id: 'EQ-042',
    categoria: 'Escavadeira',
    nome: 'Escavadeira Modelo 320',
    frente: 'Mina Norte',
    disponivel: true,
  },
  {
    id: 'CT-018',
    categoria: 'Caminhão',
    nome: 'Caminhão basculante Modelo FMX',
    frente: 'Mina Norte',
    disponivel: false,
  },
] as const

export type EstadoInspecaoCampo = {
  etapa: EtapaInspecao
  equipamentoId: string
  frente: string
  horimetro: string
  respostas: Record<number, CondicaoCampo>
  ocorrencias: Record<number, { descricao: string; anexos: string[] }>
  itemOcorrencia: number
  confirmadoEm?: string
}

export function estadoInicialCampo(): EstadoInspecaoCampo {
  return {
    etapa: 'selecao',
    equipamentoId: 'EQ-042',
    frente: 'Mina Norte',
    horimetro: '3.248',
    respostas: Object.fromEntries(
      Array.from({ length: 12 }, (_, indice) => [
        indice + 1,
        indice === 2 ? 'nao-conforme' : indice === 11 ? 'na' : 'conforme',
      ]),
    ) as Record<number, CondicaoCampo>,
    ocorrencias: {
      3: { descricao: 'O alarme de ré não emitiu som durante a verificação.', anexos: [] },
    },
    itemOcorrencia: 3,
  }
}
