import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { rotulosResposta, useChecklist } from '../presentation/hooks/useChecklist'

const { listarEquipamentos, listarModelos, buscarRascunho, salvarRascunho } = vi.hoisted(() => ({
  listarEquipamentos: vi.fn(),
  listarModelos: vi.fn(),
  buscarRascunho: vi.fn(),
  salvarRascunho: vi.fn(),
}))

vi.mock('../../../../app/composicao/preenchimento', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../../../app/composicao/preenchimento')>()
  return {
    ...original,
    cadastroEquipamentos: { listar: listarEquipamentos },
    modelosPreenchimento: { listarModelos, buscarRascunho },
    persistenciaPreenchimento: { salvarLocal: salvarRascunho },
  }
})

const equipamentos = [
  { id: '1', ativo: true, categoria: 'CAMINHAO' },
  { id: '2', ativo: true, categoria: 'ESCAVADEIRA' },
  { id: '3', ativo: false, categoria: 'CAMINHAO' },
]

const modelos = [
  {
    id: 'modelo-1',
    categoria: 'CAMINHAO',
    grupos: [
      {
        id: 'grupo-1',
        itens: [{ id: 'item-1' }, { id: 'item-2' }],
      },
    ],
  },
  {
    id: 'modelo-2',
    categoria: 'ESCAVADEIRA',
    grupos: [
      {
        id: 'grupo-2',
        itens: [{ id: 'item-3' }],
      },
    ],
  },
]

function criarWrapper(caminho = '/checklist') {
  return function Wrapper({ children }: PropsWithChildren) {
    return <MemoryRouter initialEntries={[caminho]}>{children}</MemoryRouter>
  }
}

describe('useChecklist', () => {
  it('não apresenta o resultado de um salvamento antigo após selecionar outro equipamento', async () => {
    let concluir!: () => void
    salvarRascunho.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          concluir = resolve
        }),
    )
    const { result } = renderHook(() => useChecklist(), { wrapper: criarWrapper() })
    let operacao!: Promise<void>
    act(() => {
      operacao = result.current.salvarRascunho()
    })
    act(() => result.current.definirEquipamentoId('2'))
    await act(async () => {
      concluir()
      await operacao
    })
    expect(result.current.modelo?.id).toBe('modelo-2')
    expect(result.current.aviso).toBe('')
  })
  beforeEach(() => {
    vi.clearAllMocks()

    listarEquipamentos.mockReturnValue(equipamentos)
    listarModelos.mockReturnValue(modelos)
    buscarRascunho.mockReturnValue({})
  })

  // Inicialização e seleção do equipamento

  it('deve iniciar com o primeiro equipamento ativo', () => {
    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    expect(result.current.equipamentoId).toBe('1')
    expect(result.current.equipamentos).toHaveLength(2)
  })

  it('deve selecionar o equipamento informado na URL', () => {
    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper('/checklist?equipamentoId=2'),
    })

    expect(result.current.equipamentoId).toBe('2')
    expect(result.current.modelo?.id).toBe('modelo-2')
    expect(buscarRascunho).toHaveBeenCalledWith('modelo-2', '2')
  })

  it('deve usar o primeiro equipamento quando o ID da URL for inválido', () => {
    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper('/checklist?equipamentoId=999'),
    })

    expect(result.current.equipamentoId).toBe('1')
  })

  it('deve iniciar sem respostas quando não existem equipamentos', async () => {
    listarEquipamentos.mockReturnValue([])

    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    expect(result.current.equipamentoId).toBe('')
    expect(result.current.respostas).toEqual({})
    expect(buscarRascunho).not.toHaveBeenCalled()

    await act(async () => {
      await result.current.salvarRascunho()
    })

    expect(salvarRascunho).not.toHaveBeenCalled()
  })

  // Modelo e respostas

  it('deve selecionar o modelo conforme a categoria do equipamento', () => {
    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper('/checklist?equipamentoId=2'),
    })

    expect(result.current.modelo?.id).toBe('modelo-2')
  })

  it('deve limpar as respostas quando não existe modelo de checklist', async () => {
    listarModelos.mockReturnValue([])

    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    expect(result.current.modelo).toBeNull()
    expect(result.current.respostas).toEqual({})
    expect(buscarRascunho).not.toHaveBeenCalled()

    await act(async () => {
      await result.current.salvarRascunho()
    })

    expect(salvarRascunho).not.toHaveBeenCalled()
  })

  it('deve retornar progresso zero quando não existem itens', () => {
    listarModelos.mockReturnValue([
      {
        id: 'modelo-vazio',
        categoria: 'CAMINHAO',
        grupos: [],
      },
    ])

    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    expect(result.current.itens).toHaveLength(0)
    expect(result.current.respondidos).toBe(0)
    expect(result.current.progresso).toBe(0)
  })

  it('deve carregar o rascunho do equipamento', () => {
    buscarRascunho.mockReturnValue({
      'item-1': {
        condicao: 'CONFORME',
        observacao: '',
      },
    })

    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    expect(result.current.respostas['item-1'].condicao).toBe('CONFORME')
  })

  // Atualização das respostas e evidências

  it('deve atualizar a resposta de um item', () => {
    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    act(() => {
      result.current.atualizar('item-1', {
        condicao: 'CONFORME',
      })
    })

    expect(result.current.respostas['item-1'].condicao).toBe('CONFORME')
  })

  it('deve preservar a observação quando ela não é alterada', () => {
    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    act(() => {
      result.current.atualizar('item-1', {
        observacao: 'Pneu desgastado',
      })
    })

    act(() => {
      result.current.atualizar('item-1', {
        condicao: 'NAO_CONFORME',
      })
    })

    expect(result.current.respostas['item-1'].observacao).toBe('Pneu desgastado')
  })

  it('deve anexar o nome do arquivo à resposta do item', () => {
    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    const arquivo = new File(['foto'], 'pneu.jpg', {
      type: 'image/jpeg',
    })

    const evento = {
      target: { files: [arquivo] },
    } as unknown as React.ChangeEvent<HTMLInputElement>

    act(() => {
      result.current.anexar('item-1', evento)
    })

    expect(result.current.respostas['item-1'].evidenciaNome).toBe('pneu.jpg')
  })

  it('não deve anexar quando nenhum arquivo for selecionado', () => {
    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    const evento = {
      target: { files: [] },
    } as unknown as React.ChangeEvent<HTMLInputElement>

    act(() => {
      result.current.anexar('item-1', evento)
    })

    expect(result.current.respostas['item-1']).toBeUndefined()
  })

  it('não deve anexar quando a lista de arquivos for undefined', () => {
    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    const evento = {
      target: { files: undefined },
    } as unknown as React.ChangeEvent<HTMLInputElement>

    act(() => {
      result.current.anexar('item-1', evento)
    })

    expect(result.current.respostas['item-1']).toBeUndefined()
  })

  // Salvamento do rascunho

  it('deve salvar o rascunho', async () => {
    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    await act(async () => {
      await result.current.salvarRascunho()
    })

    expect(salvarRascunho).toHaveBeenCalledWith('modelo-1', '1', result.current.respostas)

    expect(result.current.aviso).toBe('Rascunho salvo neste navegador.')
  })

  // Avisos e acessibilidade

  it('não deve rolar a página quando não existe aviso', () => {
    const scrollSpy = vi.spyOn(window, 'scrollTo')

    renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    expect(scrollSpy).not.toHaveBeenCalled()

    scrollSpy.mockRestore()
  })

  it('preserva foco e rolagem após salvar', async () => {
    const scrollSpy = vi.spyOn(window, 'scrollTo')

    const { result } = renderHook(() => useChecklist(), {
      wrapper: criarWrapper(),
    })

    const paragrafo = document.createElement('p')
    paragrafo.tabIndex = -1
    document.body.appendChild(paragrafo)

    result.current.referenciaAviso.current = paragrafo

    await act(async () => {
      await result.current.salvarRascunho()
    })

    await waitFor(() => {
      expect(scrollSpy).not.toHaveBeenCalled()

      expect(document.activeElement).not.toBe(paragrafo)
    })

    paragrafo.remove()
    scrollSpy.mockRestore()
  })

  // Rótulos

  it('deve disponibilizar os rótulos das respostas', () => {
    expect(rotulosResposta.CONFORME).toBe('Conforme')
    expect(rotulosResposta.NAO_CONFORME).toBe('Não conforme')
    expect(rotulosResposta.NAO_APLICAVEL).toBe('Não aplicável')
  })
})
