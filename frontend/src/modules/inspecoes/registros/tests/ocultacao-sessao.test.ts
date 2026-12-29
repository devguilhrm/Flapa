import { afterEach, beforeEach, expect, it } from 'vitest'
import { chaveContextual, configurarContextoLocal } from '../../../../lib/contexto-local'
import { criarRemocaoDaConsulta } from '../application/remover'
import {
  criarRegistrosRemovidosDaSessao,
  limparOcultacoesDaConsulta,
} from '../infrastructure/registros-removidos-local'

const consulta = criarRemocaoDaConsulta(
  criarRegistrosRemovidosDaSessao(() => chaveContextual('consulta')),
)
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(() => configurarContextoLocal(null))

it('oculta somente para o ator e frente atuais, sem modificar a fonte de registros', () => {
  configurarContextoLocal('ana', 'norte')
  consulta.remover({ tipo: 'inspecao', id: 'ordem' })
  expect(consulta.listar()).toEqual([{ tipo: 'inspecao', id: 'ordem' }])
  configurarContextoLocal('bruno', 'norte')
  expect(consulta.listar()).toEqual([])
  configurarContextoLocal('ana', 'sul')
  expect(consulta.listar()).toEqual([])
  configurarContextoLocal('ana', 'norte')
  expect(consulta.restaurar({ tipo: 'inspecao', id: 'ordem' })).toEqual([])
})

it('não conserva a ocultação depois do fim da sessão da aba nem importa a chave global antiga', () => {
  localStorage.setItem(
    'flapa-registros-removidos-consulta-v1',
    JSON.stringify([{ tipo: 'inspecao', id: 'legado' }]),
  )
  configurarContextoLocal('ana', 'norte')
  expect(consulta.listar()).toEqual([])
  consulta.remover({ tipo: 'nao-conformidade', id: 'nc' })
  sessionStorage.clear()
  expect(consulta.listar()).toEqual([])
})

it('logout limpa somente ocultações, preservando cópias e preferências offline', () => {
  configurarContextoLocal('ana', 'norte')
  consulta.remover({ tipo: 'inspecao', id: 'ordem' })
  sessionStorage.setItem('outro-contexto-preparado', 'preservado')
  limparOcultacoesDaConsulta()
  expect(consulta.listar()).toEqual([])
  expect(sessionStorage.getItem('outro-contexto-preparado')).toBe('preservado')
})
