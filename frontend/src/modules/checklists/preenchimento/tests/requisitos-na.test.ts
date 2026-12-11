import { expect, it } from 'vitest'
import { consultarRequisitos } from '../domain/requisitos'
import type { GrupoChecklist } from '../domain/dados'
const grupos: GrupoChecklist[] = [
  {
    id: 'grupo',
    titulo: 'Grupo',
    itens: [
      {
        id: 'item',
        grupo_id: 'grupo',
        codigo: '1',
        descricao: 'Acessório',
        instrucao: '',
        obrigatorio: true,
        permiteNa: true,
        exigeObservacaoNc: true,
        exigeEvidenciaNc: true,
      },
    ],
  },
]
it('aceita NA com foto verificada como alternativa à observação', () => {
  expect(
    consultarRequisitos(
      grupos,
      { item: { condicao: 'NAO_APLICAVEL', observacao: '', evidenciaIds: ['foto'] } },
      { justificarNa: true, evidencia: 'id' },
    ),
  ).toEqual({})
})
it('nome de arquivo local não comprova recebimento central quando a política exige ID', () => {
  expect(
    consultarRequisitos(
      grupos,
      { item: { condicao: 'NAO_APLICAVEL', observacao: '', evidenciaNome: 'foto.png' } },
      { justificarNa: true, evidencia: 'id' },
    ),
  ).toEqual({ item: ['justificativaNa'] })
})
it('aceita NA com observação e sem foto', () => {
  expect(
    consultarRequisitos(
      grupos,
      { item: { condicao: 'NAO_APLICAVEL', observacao: 'Sem acessório' } },
      { justificarNa: true, evidencia: 'id' },
    ),
  ).toEqual({})
})

it('nome demonstrativo também não representa foto persistida para justificar NA', () => {
  expect(
    consultarRequisitos(
      grupos,
      {
        item: { condicao: 'NAO_APLICAVEL', observacao: '', evidenciaNome: 'foto.png' },
      },
      { justificarNa: true, evidencia: 'nome' },
    ),
  ).toEqual({ item: ['justificativaNa'] })
})
