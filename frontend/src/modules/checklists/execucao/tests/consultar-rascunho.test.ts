import { describe, expect, it } from 'vitest'
import { criarConsultaInspecaoRascunho } from '../application/consultar-rascunho'

describe('consulta de inspeção em rascunho', () => {
  it('seleciona a primeira revisão em rascunho', async () => {
    const consultar = criarConsultaInspecaoRascunho(
      {
        listar: async () => [
          { id: 'concluida', statusRevisao: 'CONCLUIDA' },
          { id: 'rascunho', statusRevisao: 'RASCUNHO' },
        ],
      },
      () => 'frente',
    )
    await expect(consultar()).resolves.toBe('rascunho')
  })

  it('informa quando não existe revisão em rascunho', async () => {
    const consultar = criarConsultaInspecaoRascunho({ listar: async () => [] }, () => 'frente')
    await expect(consultar()).rejects.toThrow(/não há inspeção em rascunho/i)
  })
})
