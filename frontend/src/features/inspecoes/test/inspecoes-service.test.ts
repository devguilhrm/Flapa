import { afterEach, describe, expect, it } from 'vitest'
import type { Inspecao } from '../../../models/inspecoesModel'
import { inspecoesService } from '../../../services/inspecoes/inspecoes'

const inspecaoTeste: Inspecao = {
  id: 'ins-teste',
  codigo: 'INS-TESTE',
  equipamento_id: '1',
  revisao_atual: {
    id: 'revisao-teste',
    inspecao_id: 'ins-teste',
    numero: 1,
    versao_checklist_id: 'versao-checklist-teste',
    inspetor_id: 'usuario-teste',
    frente_id: null,
    status: 'RASCUNHO',
    versao_lock: 1,
    snapshot_cadastro: {
      inspetor: {
        id: 'usuario-teste',
        nome: 'Inspetor Teste',
      },
    },
    iniciada_em_dispositivo: '2026-11-23T10:00:00-03:00',
    finalizada_em_dispositivo: null,
    recebida_em: '2026-11-23T10:00:01-03:00',
    selada_em: null,
    horimetro: '100.00',
    quilometragem: null,
    local_descricao: '',
    observacao: '',
    criado_em: '2026-11-23T10:00:01-03:00',
  },
  modeloChecklistId: 'modelo-teste',
  inspetorId: 'usuario-teste',
  frota: 'FL-TESTE',
  equipamento: 'Equipamento Teste',
  categoria: 'Escavadeira',
  modeloChecklist: 'Checklist Teste',
  inspetor: 'Inspetor Teste',
  dataInicio: '2026-11-23T10:00:00',
  dataFim: null,
  horimetro: 100,
  quilometragem: null,
  status: 'EM_ANDAMENTO',
  resultado: 'PENDENTE',
  liberadoParaUso: null,
  assinatura: null,
}

afterEach(() => {
  inspecoesService.excluir(inspecaoTeste.id)
})

describe('inspecoesService', () => {
  it('lista sem expor a coleção interna e busca pelo ID', () => {
    const primeiraLista = inspecoesService.listar()
    expect(primeiraLista).not.toBe(inspecoesService.listar())
    expect(inspecoesService.buscarPorId('ins-001')).toBeDefined()
    expect(inspecoesService.buscarPorId('inexistente')).toBeUndefined()
  })

  it.each([
    'fl-teste',
    'equipamento teste',
    'escavadeira',
    'inspetor teste',
    'checklist teste',
    'em_andamento',
    'pendente',
  ])('pesquisa pelo termo "%s" ignorando caixa e espaços', (termo) => {
    inspecoesService.cadastrar(inspecaoTeste)

    expect(inspecoesService.buscar(`  ${termo}  `)).toContainEqual(inspecaoTeste)
  })

  it('retorna todos os registros quando a busca está vazia', () => {
    expect(inspecoesService.buscar('  ')).toEqual(inspecoesService.listar())
  })

  it('filtra inspeções pelo status', () => {
    inspecoesService.cadastrar(inspecaoTeste)

    expect(inspecoesService.listarPorStatus('EM_ANDAMENTO')).toContainEqual(inspecaoTeste)
    expect(inspecoesService.listarPorStatus('CANCELADA')).not.toContainEqual(inspecaoTeste)
  })

  it('cadastra, atualiza e exclui uma inspeção', () => {
    inspecoesService.cadastrar(inspecaoTeste)
    expect(inspecoesService.buscarPorId(inspecaoTeste.id)).toEqual(inspecaoTeste)

    expect(inspecoesService.atualizar(inspecaoTeste.id, { status: 'CONCLUIDA' })).toBe(true)
    expect(inspecoesService.buscarPorId(inspecaoTeste.id)?.status).toBe('CONCLUIDA')
    expect(inspecoesService.excluir(inspecaoTeste.id)).toBe(true)
    expect(inspecoesService.excluir(inspecaoTeste.id)).toBe(false)
  })

  it('retorna false ao atualizar um ID inexistente', () => {
    expect(inspecoesService.atualizar('inexistente', { status: 'CANCELADA' })).toBe(false)
  })
})
