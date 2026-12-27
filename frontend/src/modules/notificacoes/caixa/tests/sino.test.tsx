import { act, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { caixaAvisos } from '../../../../app/composicao/notificacoes'
import { preferenciasCentrais } from '../../../../app/composicao/preferencias'
import { SinoNotificacoes } from '../presentation/SinoNotificacoes'
type PreferenciasCentrais = Awaited<ReturnType<typeof preferenciasCentrais.obter>>
const sessao = vi.hoisted(() => ({ usuario: { id: 'ator-a', frenteId: 'frente-a' } }))
vi.mock('../../../acessos/api/presentation/useSessao', () => ({ useSessao: () => sessao }))
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.useRealTimers()
})
it('descarta a preferência do ator anterior antes de consultar contagem no novo contexto', async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  let concluir!: (dados: PreferenciasCentrais) => void
  const obter = vi
    .spyOn(preferenciasCentrais, 'obter')
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          concluir = resolve
        }),
    )
    .mockResolvedValue({
      version: 1,
      systemNotices: false,
      inspectionSummary: false,
      updatedAt: null,
    })
  const contar = vi.spyOn(caixaAvisos, 'naoLidas').mockResolvedValue(99)
  const { rerender } = render(
    <MemoryRouter>
      <SinoNotificacoes />
    </MemoryRouter>,
  )
  await waitFor(() => expect(obter).toHaveBeenCalledOnce())
  sessao.usuario = { id: 'ator-b', frenteId: 'frente-b' }
  rerender(
    <MemoryRouter>
      <SinoNotificacoes />
    </MemoryRouter>,
  )
  await waitFor(() => expect(obter).toHaveBeenCalledTimes(2))
  await act(async () => {
    concluir({ version: 1, systemNotices: true, inspectionSummary: false, updatedAt: null })
  })
  expect(contar).not.toHaveBeenCalled()
  expect(screen.queryByLabelText('99 notificações não lidas')).not.toBeInTheDocument()
})
