import { afterEach, beforeEach, expect, it } from 'vitest'
import { configurarContextoLocal, chaveContextual } from '../../../../lib/contexto-local'
import { criarEstadoInspecaoCampo } from '../application/estado'
import { estadoInicialCampo, gruposCampo } from '../infrastructure/exemplos'
import {
  chaveInspecaoCampo,
  repositorioInspecaoCampoLocal,
} from '../infrastructure/repositorio-local'

const novoId = '11111111-2222-4333-8444-555555555555'
const fluxo = criarEstadoInspecaoCampo(
  repositorioInspecaoCampoLocal,
  estadoInicialCampo,
  gruposCampo,
  () => novoId,
)

beforeEach(() => {
  configurarContextoLocal(null)
  localStorage.clear()
})
afterEach(() => configurarContextoLocal(null))

function guardarConclusao() {
  localStorage.setItem(
    chaveContextual(chaveInspecaoCampo),
    JSON.stringify({
      ...estadoInicialCampo(),
      etapa: 'conclusao',
      confirmadoEm: '2026-12-30T10:00:00Z',
    }),
  )
}

it('mantém identidades e histórico ao recarregar e rejeita gravação de uma aba antiga', () => {
  guardarConclusao()
  const anterior = fluxo.carregar()
  const nova = fluxo.nova()
  expect(nova.id).toBe(novoId)
  expect(fluxo.carregar()).toEqual(nova)
  expect(fluxo.listar().map((item) => item.id)).toEqual(['campo-local', novoId])
  expect(() => fluxo.salvar(anterior)).toThrow('A inspeção atual mudou')
  expect(fluxo.carregar()).toEqual(nova)
  expect(fluxo.listar()).toHaveLength(2)
})

it('não substitui uma inspeção em andamento por outra', () => {
  guardarConclusao()
  fluxo.nova()
  const salvo = localStorage.getItem(chaveInspecaoCampo)
  expect(() => fluxo.nova()).toThrow('Conclua a inspeção atual')
  expect(localStorage.getItem(chaveInspecaoCampo)).toBe(salvo)
})

it('isola o histórico por contexto local e recupera o acervo original ao retornar', () => {
  configurarContextoLocal('ana', 'norte')
  guardarConclusao()
  fluxo.nova()
  configurarContextoLocal('bruno', 'norte')
  expect(fluxo.listar()).toEqual([])
  configurarContextoLocal('ana', 'sul')
  expect(fluxo.listar()).toEqual([])
  configurarContextoLocal('ana', 'norte')
  expect(fluxo.listar().map((item) => item.id)).toEqual(['campo-local', novoId])
})
