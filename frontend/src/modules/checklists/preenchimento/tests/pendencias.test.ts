import { describe, expect, it } from 'vitest'
import type { GrupoChecklist } from '../domain/dados'
import { consultarPendencias } from '../domain/pendencias'

const grupos: GrupoChecklist[] = [
  {
    id: 'g',
    titulo: 'Segurança',
    itens: [
      {
        id: 'i',
        grupo_id: 'g',
        codigo: 'SEG',
        descricao: 'Freios',
        instrucao: 'Verifique',
        obrigatorio: true,
        permiteNa: false,
        exigeObservacaoNc: true,
        exigeEvidenciaNc: true,
      },
    ],
  },
]
describe('Requisitos de preenchimento', () => {
  it('exige justificativa de não aplicável e aceita justificativa sem anexo', () => {
    const permitidos = grupos.map((grupo) => ({
      ...grupo,
      itens: grupo.itens.map((item) => ({ ...item, permiteNa: true })),
    }))
    expect(
      consultarPendencias(permitidos, { i: { condicao: 'NAO_APLICAVEL', observacao: '  ' } }, false)
        .i,
    ).toHaveLength(1)
    expect(
      consultarPendencias(
        permitidos,
        {
          i: {
            condicao: 'NAO_APLICAVEL',
            observacao: 'Equipamento não utiliza este componente.',
          },
        },
        false,
      ),
    ).toEqual({})
  })
  it('mantém pendências de uma resposta marcada sem justificativa e evidência', () => {
    expect(
      consultarPendencias(grupos, { i: { condicao: 'NAO_CONFORME', observacao: '  ' } }, false).i,
    ).toHaveLength(2)
  })
  it('nome de arquivo demonstrativo não comprova upload na plataforma', () => {
    const respostas = {
      i: {
        condicao: 'NAO_CONFORME' as const,
        observacao: 'Pedal danificado',
        evidenciaNome: 'freios.jpg',
      },
    }
    expect(consultarPendencias(grupos, respostas, true)).toEqual({})
    expect(consultarPendencias(grupos, respostas, false).i).toHaveLength(1)
  })
  it('aceita resposta conforme sem exigir documentos de não conformidade', () => {
    expect(
      consultarPendencias(grupos, { i: { condicao: 'CONFORME', observacao: '' } }, false),
    ).toEqual({})
  })
})
