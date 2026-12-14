import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import * as composicao from '../../../../app/composicao/conclusao-checklist'
import type { DadosExecucaoChecklist } from '../domain/dados'
import { useConclusaoChecklist } from '../presentation/hooks/useConclusaoChecklist'
const dados: DadosExecucaoChecklist = {
  inspecao: { id: 'os', codigo: 'OS', equipamento: 'FL-1', categoria: 'Trator', inspetor: 'Ana' },
  revisao: { id: 'nova', numero: 2, status: 'RASCUNHO', versaoLock: 1, podeEditar: true },
  checklist: { id: 'modelo', nome: 'Rotina', tipo: '', versao: 1, grupos: [] },
  respostas: { item: { condicao: 'NAO_CONFORME', observacao: 'Complemento' } },
  pendencias: {},
  anomaliasExistentes: [
    {
      id: 'nc-1',
      itemId: 'item',
      componenteId: 'motor',
      tipoDefeitoId: 'vazamento',
      gravidade: 'HIGH',
      descricao: 'Vazamento',
      existente: true,
    },
    {
      id: 'nc-2',
      itemId: 'item',
      componenteId: 'freio',
      tipoDefeitoId: 'desgaste',
      gravidade: 'CRITICAL',
      descricao: 'Desgaste',
      existente: true,
    },
  ],
}
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
it('mantém todas as NCs da origem sem gerar novas identidades nem editar a classificação', async () => {
  const catalogo = vi
    .spyOn(composicao, 'consultarClassificacoesConclusao')
    .mockResolvedValue({ componentes: [], defeitos: [] })
  const { result } = renderHook(() => useConclusaoChecklist(dados, dados.respostas))
  act(() => result.current.abrir())
  expect(result.current.anomalias).toMatchObject([
    { id: 'nc-1', gravidade: 'HIGH' },
    { id: 'nc-2', gravidade: 'CRITICAL' },
  ])
  act(() => result.current.alterarAnomalia('nc-1', { gravidade: 'LOW' }))
  expect(result.current.anomalias[0].gravidade).toBe('HIGH')
  expect(catalogo).not.toHaveBeenCalled()
})
it('não mostra resultado do PDF anterior como conclusão da nova revisão', async () => {
  vi.spyOn(composicao, 'concluirChecklist').mockResolvedValue({
    documento: { id: 'pdf-antigo', hash: 'hash' },
    atendida: false,
  })
  const original = {
    ...dados,
    revisao: {
      ...dados.revisao,
      id: 'origem',
      numero: 1,
      status: 'SELADA' as const,
      podeEditar: false,
    },
  }
  const { result, rerender } = renderHook(
    ({ atual }) => useConclusaoChecklist(atual, atual.respostas),
    { initialProps: { atual: original as DadosExecucaoChecklist } },
  )
  act(() => result.current.abrir())
  act(() => result.current.definirConcordou(true))
  await act(() => result.current.confirmar())
  expect(result.current.resultado?.documento.id).toBe('pdf-antigo')
  rerender({ atual: dados })
  await waitFor(() => expect(result.current.resultado).toBeNull())
  expect(result.current.aberto).toBe(false)
})
it('descarta uma conclusão tardia da revisão anterior depois de trocar a URL', async () => {
  let concluir!: (resultado: { documento: { id: string; hash: string }; atendida: boolean }) => void
  vi.spyOn(composicao, 'concluirChecklist').mockReturnValue(
    new Promise((resolve) => {
      concluir = resolve
    }),
  )
  const original = {
    ...dados,
    revisao: {
      ...dados.revisao,
      id: 'origem',
      numero: 1,
      status: 'SELADA' as const,
      podeEditar: false,
    },
  }
  const { result, rerender } = renderHook(
    ({ atual }) => useConclusaoChecklist(atual, atual.respostas),
    { initialProps: { atual: original as DadosExecucaoChecklist } },
  )
  act(() => result.current.abrir())
  act(() => result.current.definirConcordou(true))
  let envio!: Promise<void>
  act(() => {
    envio = result.current.confirmar()
  })
  rerender({ atual: dados })
  await act(async () => {
    concluir({ documento: { id: 'pdf-atrasado', hash: 'hash' }, atendida: false })
    await envio
  })
  expect(result.current.resultado).toBeNull()
  expect(result.current.enviando).toBe(false)
})
