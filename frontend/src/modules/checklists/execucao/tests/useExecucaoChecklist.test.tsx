import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useExecucaoChecklist } from '../presentation/hooks/useExecucaoChecklist'
import { preferenciasConfiguracao } from '../../../../app/composicao/preferencias'

const { carregar, salvar, enviarEvidencia } = vi.hoisted(() => ({
  carregar: vi.fn(),
  salvar: vi.fn(),
  enviarEvidencia: vi.fn(),
}))

vi.mock('../../../../app/composicao/execucao-checklist', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../app/composicao/execucao-checklist')>()),
  execucaoChecklistService: {
    carregar,
    salvar,
    enviarEvidencia,
  },
}))

const dadosExecucao = {
  revisao: {
    id: 'inspecao-1',
    versaoLock: 1,
    podeEditar: true,
  },
  respostas: {},
  checklist: {
    grupos: [
      {
        id: 'grupo-1',
        nome: 'Pneus',
        itens: [
          {
            id: 'item-1',
            obrigatorio: true,
            exigeObservacaoNc: true,
            exigeEvidenciaNc: true,
          },
          {
            id: 'item-2',
            obrigatorio: false,
            exigeObservacaoNc: false,
            exigeEvidenciaNc: false,
          },
        ],
      },
    ],
  },
}

function criarWrapper() {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <MemoryRouter initialEntries={['/inspecoes/inspecao-1/checklist']}>
        <Routes>
          <Route path="/inspecoes/:inspecaoId/checklist" element={<>{children}</>} />
        </Routes>
      </MemoryRouter>
    )
  }
}

describe('useExecucaoChecklist', () => {
  it('preserva a edição e o conflito quando a consulta de reconciliação falha', async () => {
    const { result } = renderHook(() => useExecucaoChecklist(), { wrapper: criarWrapper() })
    await waitFor(() => expect(result.current.dados).not.toBeNull())
    act(() =>
      result.current.atualizar('item-1', {
        condicao: 'CONFORME',
        observacao: 'Conferido em campo',
      }),
    )
    salvar.mockRejectedValueOnce(Object.assign(new Error('Conflito'), { status: 409 }))
    await act(async () => {
      await result.current.salvar()
    })
    carregar.mockRejectedValueOnce(new Error('Rede indisponível'))
    await act(async () => {
      await result.current.recarregarSemConflito()
    })
    expect(result.current.dados?.revisao.id).toBe('inspecao-1')
    expect(result.current.respostas['item-1'].observacao).toBe('Conferido em campo')
    expect(result.current.estado).toBe('Conflito de versão')
    expect(result.current.erro).toBe('Rede indisponível')
    await act(async () => {
      await result.current.salvar()
    })
    expect(salvar).toHaveBeenCalledTimes(1)
  })

  it('preserva a leitura mais recente quando a resposta anterior chega depois da troca de modo', async () => {
    let concluirAnterior!: (valor: typeof dadosExecucao) => void
    const anterior = new Promise<typeof dadosExecucao>((resolve) => {
      concluirAnterior = resolve
    })
    carregar
      .mockImplementationOnce(() => anterior)
      .mockResolvedValueOnce({
        ...dadosExecucao,
        revisao: { ...dadosExecucao.revisao, id: 'revisao-mais-recente' },
      })
    const { result } = renderHook(() => useExecucaoChecklist(), { wrapper: criarWrapper() })
    await act(async () => result.current.alterarModoDemo(false))
    await waitFor(() => expect(result.current.dados?.revisao.id).toBe('revisao-mais-recente'))
    await act(async () => concluirAnterior(dadosExecucao))
    expect(result.current.dados?.revisao.id).toBe('revisao-mais-recente')
  })
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()

    carregar.mockResolvedValue(structuredClone(dadosExecucao))
    salvar.mockResolvedValue({ versaoLock: 2 })
    enviarEvidencia.mockResolvedValue({
      id: 'evidencia-1',
      nome: 'foto.jpg',
      versaoLock: 2,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('deve carregar os dados da inspeção', async () => {
    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    expect(carregar).toHaveBeenCalledWith('inspecao-1', true)
    expect(result.current.estado).toBe('Salvo')
  })

  it.each([true, false])(
    'com autosalvamento desligado, preserva automaticamente somente a cópia preparada local=%s',
    async (local) => {
      vi.spyOn(preferenciasConfiguracao, 'carregar').mockReturnValue({
        avisosNoSistema: true,
        resumoDeInspecoes: false,
        salvarRascunhoAutomaticamente: false,
      })
      const continuidade = { local, pendentes: 0, versaoCentral: 1, conflito: false }
      carregar.mockResolvedValue({ ...structuredClone(dadosExecucao), continuidade })
      salvar.mockResolvedValue({
        versaoLock: 2,
        continuidade: { ...continuidade, pendentes: 1 },
      })
      const { result } = renderHook(() => useExecucaoChecklist(undefined, true), {
        wrapper: criarWrapper(),
      })
      await waitFor(() => expect(result.current.dados).not.toBeNull())
      vi.useFakeTimers()
      act(() =>
        result.current.atualizar('item-1', {
          condicao: 'CONFORME',
          observacao: 'Edição preservada na cópia preparada',
        }),
      )
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000)
      })
      if (local) {
        expect(salvar).toHaveBeenCalledWith(
          'inspecao-1',
          1,
          {
            'item-1': expect.objectContaining({
              condicao: 'CONFORME',
              observacao: 'Edição preservada na cópia preparada',
            }),
          },
          false,
        )
        expect(result.current.dados?.continuidade?.pendentes).toBe(1)
        expect(result.current.estado).toBe('Salvo')
      } else {
        expect(salvar).not.toHaveBeenCalled()
        expect(result.current.estado).toBe('Alterações pendentes')
      }
    },
  )

  it('deve apresentar erro quando o carregamento falhar', async () => {
    carregar.mockRejectedValueOnce(new Error('Erro de carregamento'))

    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.erro).toBe('Erro de carregamento')
    })
  })

  it('deve apresentar mensagem padrão quando o carregamento falhar com valor não Error', async () => {
    carregar.mockRejectedValueOnce('erro inesperado')

    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.erro).toBe('Falha ao carregar a inspeção.')
    })
  })

  it('deve salvar as respostas e atualizar a versão', async () => {
    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    act(() => {
      result.current.atualizar('item-1', {
        condicao: 'CONFORME',
      })
    })

    await act(async () => {
      await result.current.salvar()
    })

    expect(salvar).toHaveBeenCalledWith(
      'inspecao-1',
      1,
      expect.objectContaining({
        'item-1': expect.objectContaining({
          condicao: 'CONFORME',
        }),
      }),
      true,
    )

    expect(result.current.estado).toBe('Salvo')
    expect(result.current.dados?.revisao.versaoLock).toBe(2)
  })

  it('deve tratar conflito de versão ao salvar', async () => {
    salvar.mockRejectedValueOnce(Object.assign(new Error('Conflito detectado'), { status: 409 }))

    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    await act(async () => {
      await result.current.salvar()
    })

    expect(result.current.estado).toBe('Conflito de versão')
    expect(result.current.erro).toBe('Conflito detectado')
  })

  it('deve tratar erro comum ao salvar', async () => {
    salvar.mockRejectedValueOnce(new Error('Falha na conexão'))

    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    await act(async () => {
      await result.current.salvar()
    })

    expect(result.current.estado).toBe('Falha ao salvar')
    expect(result.current.erro).toBe('Falha na conexão')
  })

  it('preserva pendência central adicional sem sobrescrever a edição do item', async () => {
    carregar.mockResolvedValueOnce({
      ...dadosExecucao,
      pendencias: { 'item-1': ['FINDING_REQUIRED'] },
    })
    const { result } = renderHook(() => useExecucaoChecklist(undefined, true), {
      wrapper: criarWrapper(),
    })
    await waitFor(() => expect(result.current.dados).not.toBeNull())
    expect(result.current.pendenciasPorItem['item-1']).toContain(
      'Classifique a anomalia antes de concluir.',
    )
    act(() =>
      result.current.atualizar('item-1', {
        condicao: 'CONFORME',
        observacao: 'Conteúdo ainda em edição',
      }),
    )
    expect(result.current.respostas['item-1'].observacao).toBe('Conteúdo ainda em edição')
    expect(result.current.pendenciasPorItem['item-1']).toBeUndefined()
  })
  it('deve calcular pendências de resposta, observação e evidência', async () => {
    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    act(() => {
      result.current.atualizar('item-1', {
        condicao: 'NAO_CONFORME',
      })
    })

    expect(result.current.pendenciasPorItem['item-1']).toEqual([
      'Observação obrigatória para não conformidade.',
      'Evidência obrigatória para não conformidade.',
    ])
  })

  it('deve anexar evidência ao item', async () => {
    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    const arquivo = new File(['foto'], 'foto.jpg', {
      type: 'image/jpeg',
    })

    const evento = {
      target: {
        files: [arquivo],
      },
    } as unknown as React.ChangeEvent<HTMLInputElement>

    await act(async () => {
      await result.current.anexar('item-1', evento)
    })

    expect(enviarEvidencia).toHaveBeenCalled()
    expect(result.current.respostas['item-1'].evidenciaIds).toContain('evidencia-1')
    expect(result.current.respostas['item-1'].evidenciaNome).toBe('foto.jpg')
  })

  it('não deve anexar quando não existe arquivo', async () => {
    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    const evento = {
      target: { files: [] },
    } as unknown as React.ChangeEvent<HTMLInputElement>

    await act(async () => {
      await result.current.anexar('item-1', evento)
    })

    expect(enviarEvidencia).not.toHaveBeenCalled()
  })

  it('deve recarregar os dados da inspeção', async () => {
    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    carregar.mockClear()

    await act(async () => {
      await result.current.recarregarSemConflito()
    })

    expect(carregar).toHaveBeenCalledTimes(1)
    expect(result.current.recarregando).toBe(false)
  })

  it('deve executar um novo salvamento quando existe uma solicitação pendente', async () => {
    let concluirPrimeiroSalvamento!: (valor: { versaoLock: number }) => void

    salvar.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          concluirPrimeiroSalvamento = resolve
        }),
    )

    salvar.mockResolvedValueOnce({ versaoLock: 3 })

    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    let primeiroSalvamento!: Promise<void>

    act(() => {
      primeiroSalvamento = result.current.salvar()
    })

    await waitFor(() => {
      expect(salvar).toHaveBeenCalledTimes(1)
    })

    act(() => {
      void result.current.salvar()
    })

    expect(salvar).toHaveBeenCalledTimes(1)

    await act(async () => {
      concluirPrimeiroSalvamento({ versaoLock: 2 })
      await primeiroSalvamento
    })

    await waitFor(() => {
      expect(salvar).toHaveBeenCalledTimes(2)
    })

    expect(result.current.estado).toBe('Salvo')
  })

  it('deve tratar conflito de versão ao enviar evidência', async () => {
    enviarEvidencia.mockRejectedValueOnce(
      Object.assign(new Error('Conflito ao enviar evidência'), {
        status: 409,
      }),
    )

    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    const arquivo = new File(['foto'], 'foto.jpg', {
      type: 'image/jpeg',
    })

    const evento = {
      target: { files: [arquivo] },
    } as unknown as React.ChangeEvent<HTMLInputElement>

    await act(async () => {
      await result.current.anexar('item-1', evento)
    })

    expect(result.current.estado).toBe('Conflito de versão')
    expect(result.current.erro).toBe('Conflito ao enviar evidência')
  })

  it('deve tratar erro comum ao enviar evidência', async () => {
    enviarEvidencia.mockRejectedValueOnce(new Error('Falha no envio da foto'))

    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    const arquivo = new File(['foto'], 'foto.jpg', {
      type: 'image/jpeg',
    })

    const evento = {
      target: { files: [arquivo] },
    } as unknown as React.ChangeEvent<HTMLInputElement>

    await act(async () => {
      await result.current.anexar('item-1', evento)
    })

    expect(result.current.estado).toBe('Falha ao salvar')
    expect(result.current.erro).toBe('Falha no envio da foto')
  })

  it('deve apresentar mensagem padrão quando o envio falhar com valor não Error', async () => {
    enviarEvidencia.mockRejectedValueOnce({
      status: 500,
    })

    const { result } = renderHook(() => useExecucaoChecklist(), {
      wrapper: criarWrapper(),
    })

    await waitFor(() => {
      expect(result.current.dados).not.toBeNull()
    })

    const arquivo = new File(['foto'], 'foto.jpg', {
      type: 'image/jpeg',
    })

    const evento = {
      target: { files: [arquivo] },
    } as unknown as React.ChangeEvent<HTMLInputElement>

    await act(async () => {
      await result.current.anexar('item-1', evento)
    })

    expect(result.current.estado).toBe('Falha ao salvar')
    expect(result.current.erro).toBe('Falha ao enviar evidência.')
  })
})
