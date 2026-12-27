import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { TemaProvider } from '../../../../app/ThemeProvider'
import {
  preferenciasCentrais,
  preferenciasConfiguracao,
} from '../../../../app/composicao/preferencias'
import { useConfiguracoes } from '../presentation/hooks/useConfiguracoes'
import { preferenciasPadrao, type PreferenciasCentrais } from '../domain/dados'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})
function preparar() {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  vi.spyOn(preferenciasConfiguracao, 'carregar').mockReturnValue({ ...preferenciasPadrao })
  vi.spyOn(preferenciasCentrais, 'obter').mockResolvedValue({
    version: 1,
    systemNotices: true,
    inspectionSummary: false,
    updatedAt: null,
  })
  return renderHook(useConfiguracoes, { wrapper: TemaProvider })
}
it('não grava preferências locais em outro contexto depois de sair durante envio central', async () => {
  let concluir!: (dados: PreferenciasCentrais) => void
  vi.spyOn(preferenciasCentrais, 'salvar').mockImplementation(
    () =>
      new Promise((resolve) => {
        concluir = resolve
      }),
  )
  const salvarLocal = vi.spyOn(preferenciasConfiguracao, 'salvar').mockImplementation(() => {})
  const { result, unmount } = preparar()
  await waitFor(() => expect(result.current.carregando).toBe(false))
  act(() => result.current.salvarPreferencias())
  unmount()
  await act(async () => {
    concluir({ version: 2, systemNotices: true, inspectionSummary: false, updatedAt: null })
  })
  expect(salvarLocal).not.toHaveBeenCalled()
})
it('informa sucesso central e falha local separadamente e reutiliza a nova versão no retry', async () => {
  const salvar = vi.spyOn(preferenciasCentrais, 'salvar').mockResolvedValue({
    version: 2,
    systemNotices: true,
    inspectionSummary: false,
    updatedAt: null,
  })
  const salvarLocal = vi.spyOn(preferenciasConfiguracao, 'salvar').mockImplementation(() => {
    throw new Error('Quota excedida')
  })
  const { result } = preparar()
  await waitFor(() => expect(result.current.carregando).toBe(false))
  act(() => result.current.salvarPreferencias())
  await waitFor(() => expect(result.current.salvando).toBe(false))
  expect(result.current.erro).toContain('Avisos e resumo salvos no servidor')
  expect(result.current.erro).toContain('Quota excedida')
  expect(result.current.aviso).toBe('')
  salvarLocal.mockImplementation(() => {})
  act(() => result.current.salvarPreferencias())
  await waitFor(() => expect(result.current.aviso).toContain('salvos no servidor'))
  expect(salvar).toHaveBeenLastCalledWith(2, { systemNotices: true, inspectionSummary: false })
})
it('conflito central preserva edição e não altera a preferência local', async () => {
  vi.spyOn(preferenciasCentrais, 'salvar').mockRejectedValue(
    new Error('Preferência alterada em outra sessão'),
  )
  const salvarLocal = vi.spyOn(preferenciasConfiguracao, 'salvar')
  const { result } = preparar()
  await waitFor(() => expect(result.current.carregando).toBe(false))
  act(() => result.current.alterarPreferencia('resumoDeInspecoes', true))
  act(() => result.current.salvarPreferencias())
  await waitFor(() => expect(result.current.erro).toContain('outra sessão'))
  expect(result.current.preferencias.resumoDeInspecoes).toBe(true)
  expect(result.current.aviso).toBe('')
  expect(salvarLocal).not.toHaveBeenCalled()
})

it('restaura avisos centrais pela versão carregada e a preferência local somente após o ACK', async () => {
  const salvar = vi
    .spyOn(preferenciasCentrais, 'salvar')
    .mockResolvedValue({
      version: 2,
      systemNotices: true,
      inspectionSummary: false,
      updatedAt: null,
    })
  const restaurar = vi
    .spyOn(preferenciasConfiguracao, 'restaurar')
    .mockReturnValue({ ...preferenciasPadrao })
  const { result } = preparar()
  await waitFor(() => expect(result.current.carregando).toBe(false))
  act(() => result.current.alterarPreferencia('salvarRascunhoAutomaticamente', false))
  act(() => result.current.restaurarPadrao())
  await waitFor(() => expect(result.current.aviso).toContain('salvos no servidor'))
  expect(salvar).toHaveBeenCalledWith(1, { systemNotices: true, inspectionSummary: false })
  expect(restaurar).toHaveBeenCalledOnce()
  expect(result.current.preferencias).toEqual(preferenciasPadrao)
})

it('mantém gravação indisponível quando a consulta central falha e permite recuperar pela consulta explícita', async () => {
  const { result } = preparar()
  vi.mocked(preferenciasCentrais.obter).mockRejectedValueOnce(new Error('Servidor indisponível'))
  act(() => result.current.consultar())
  await waitFor(() => expect(result.current.erro).toBe('Servidor indisponível'))
  expect(result.current.podeSalvar).toBe(false)
  act(() => result.current.consultar())
  await waitFor(() => expect(result.current.podeSalvar).toBe(true))
})
