import { afterEach, expect, it } from 'vitest'
import { configurarAtorApi } from './api'
import {
  gravarRascunho,
  lerRascunho,
} from '../modules/checklists/execucao/infrastructure/rascunho-local'
import { rascunhosChecklistLocal } from '../modules/checklists/preenchimento/infrastructure/rascunhos-local'
import { repositorioInspecaoCampoLocal } from '../modules/inspecoes/campo/infrastructure/repositorio-local'
import { estadoInicialCampo } from '../modules/inspecoes/campo/infrastructure/exemplos'

afterEach(() => {
  configurarAtorApi(null)
  localStorage.clear()
})

it('preserva rascunhos distintos por ator/frente e recupera o original após retorno', () => {
  localStorage.clear()
  const legado = { versaoLock: 4, respostas: { freio: { observacao: 'Legado' } } }
  gravarRascunho('os', legado)
  configurarAtorApi('ana', 'norte')
  expect(lerRascunho('os').respostas).toEqual({})
  gravarRascunho('os', { ...legado, versaoLock: 5 })
  rascunhosChecklistLocal.salvarRascunho('modelo', 'equipamento', legado.respostas)
  repositorioInspecaoCampoLocal.salvar(estadoInicialCampo())

  configurarAtorApi('ana', 'sul')
  expect(lerRascunho('os').respostas).toEqual({})
  expect(rascunhosChecklistLocal.existeRascunho('modelo', 'equipamento')).toBe(false)
  expect(repositorioInspecaoCampoLocal.existe()).toBe(false)
  configurarAtorApi('bruno', 'norte')
  expect(lerRascunho('os').respostas).toEqual({})
  configurarAtorApi('ana', 'norte')
  expect(lerRascunho('os').versaoLock).toBe(5)
  expect(rascunhosChecklistLocal.buscarRascunho('modelo', 'equipamento')).toEqual(legado.respostas)
  expect(repositorioInspecaoCampoLocal.existe()).toBe(true)
  configurarAtorApi(null)
  expect(lerRascunho('os')).toEqual(legado)
})
