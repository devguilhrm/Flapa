import type { CondicaoCampo, EstadoInspecaoCampo, GrupoCampo } from '../domain/dados'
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
