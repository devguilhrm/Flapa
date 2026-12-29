import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { checklistService } from '../../../../app/composicao/modelos-checklist'
import type { RespostaChecklist } from '../domain/dados'
import { modelosChecklist } from '../infrastructure/modelos-exemplo'
import { rascunhosChecklistLocal } from '../infrastructure/rascunhos-local'

describe('checklistService', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('listarModelos', () => {
    it('deve listar os modelos fazendo cópias dos grupos e itens', () => {
      const modelos = checklistService.listarModelos()

      expect(modelos).toHaveLength(modelosChecklist.length)
      expect(modelos).not.toBe(modelosChecklist)

      if (modelosChecklist.length > 0) {
        expect(modelos[0]).not.toBe(modelosChecklist[0])
        expect(modelos[0].grupos).not.toBe(modelosChecklist[0].grupos)

        if (modelosChecklist[0].grupos.length > 0) {
          expect(modelos[0].grupos[0]).not.toBe(modelosChecklist[0].grupos[0])
          expect(modelos[0].grupos[0].itens).not.toBe(modelosChecklist[0].grupos[0].itens)

          if (modelosChecklist[0].grupos[0].itens.length > 0) {
            expect(modelos[0].grupos[0].itens[0]).not.toBe(modelosChecklist[0].grupos[0].itens[0])
          }
        }
      }
    })
  })

  describe('buscarModeloPorCategoria', () => {
    it('deve encontrar um modelo pela categoria', () => {
      const categoria = modelosChecklist[0].categoria

      const resultado = checklistService.buscarModeloPorCategoria(categoria)

      expect(resultado).toBeDefined()
      expect(resultado?.categoria).toBe(categoria)
    })

    it('deve retornar undefined quando a categoria não existir', () => {
      const resultado = checklistService.buscarModeloPorCategoria('CATEGORIA_INEXISTENTE')

      expect(resultado).toBeUndefined()
    })
  })

  describe('salvarRascunho', () => {
    it('deve salvar as respostas no localStorage', () => {
      const respostas = {
        'item-1': {
          observacao: 'Pneu em boas condições',
          condicao: 'CONFORME',
        },
      } as Record<string, RespostaChecklist>

      checklistService.salvarRascunho('modelo-1', 'equipamento-1', respostas)

      expect(localStorage.getItem('flapa-checklist-rascunho-modelo-1-equipamento-1')).toBe(
        JSON.stringify(respostas),
      )
    })
  })

  describe('buscarRascunho', () => {
    it('deve retornar as respostas salvas', () => {
      const respostas = {
        'item-1': {
          observacao: 'Pneu em boas condições',
          condicao: 'CONFORME',
        },
      } as Record<string, RespostaChecklist>

      localStorage.setItem(
        'flapa-checklist-rascunho-modelo-1-equipamento-1',
        JSON.stringify(respostas),
      )

      const resultado = checklistService.buscarRascunho('modelo-1', 'equipamento-1')

      expect(resultado).toEqual(respostas)
    })

    it('deve retornar um objeto vazio quando não existir rascunho', () => {
      const resultado = checklistService.buscarRascunho('modelo-1', 'equipamento-1')

      expect(resultado).toEqual({})
    })

    it('deve retornar um objeto vazio quando o JSON estiver inválido', () => {
      localStorage.setItem('flapa-checklist-rascunho-modelo-1-equipamento-1', '{json inválido')

      const resultado = checklistService.buscarRascunho('modelo-1', 'equipamento-1')

      expect(resultado).toEqual({})
    })

    it('deve retornar um objeto vazio quando ocorrer erro ao acessar o localStorage', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Erro no armazenamento')
      })

      const resultado = checklistService.buscarRascunho('modelo-1', 'equipamento-1')

      expect(resultado).toEqual({})
    })
  })

  describe('excluirRascunho', () => {
    it('deve excluir o rascunho salvo', () => {
      localStorage.setItem('flapa-checklist-rascunho-modelo-1-equipamento-1', '{}')

      checklistService.excluirRascunho('modelo-1', 'equipamento-1')

      expect(localStorage.getItem('flapa-checklist-rascunho-modelo-1-equipamento-1')).toBeNull()
    })
  })

  describe('criarChaveRascunho', () => {
    it('deve criar a chave com os identificadores do modelo e equipamento', () => {
      const resultado = rascunhosChecklistLocal.criarChaveRascunho('modelo-1', 'equipamento-1')

      expect(resultado).toBe('flapa-checklist-rascunho-modelo-1-equipamento-1')
    })
  })
})
