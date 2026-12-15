import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ErroApi } from '../../../../lib/erro-api'
import { sessaoOperacional } from '../../../../app/composicao/sessao'
import { SessaoProvider } from '../presentation/hooks/useSessao'
import { SelecaoOperacionalPagina } from '../presentation/pages/SelecaoOperacionalPagina'

afterEach(() => vi.restoreAllMocks())
function montar() {
  const entrar = vi.fn().mockResolvedValue({
    id: 'tecnico',
    nome: 'Ana',
    perfil: 'tecnico',
    email: '',
    frenteId: 'norte',
  })
  render(
    <MemoryRouter
      initialEntries={['/login']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <SessaoProvider operacoes={{ consultar: () => null, entrar, sair: () => {} }}>
        <Routes>
          <Route path="/login" element={<SelecaoOperacionalPagina />} />
          <Route path="*" element={<h1>Área técnica</h1>} />
        </Routes>
      </SessaoProvider>
    </MemoryRouter>,
  )
  return entrar
}
describe('Seleção operacional na interface', () => {
  it('carrega o diretório, exige frente e inicia contexto sem senha', async () => {
    vi.spyOn(sessaoOperacional, 'listar').mockResolvedValue([
      {
        id: 'tecnico',
        name: 'Ana',
        role: 'tecnico',
        workFronts: [{ id: 'norte', code: 'N', name: 'Norte' }],
      },
    ])
    const entrar = montar()
    const pessoa = userEvent.setup()
    await pessoa.selectOptions(await screen.findByLabelText('Usuário'), 'tecnico')
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled()
    await pessoa.selectOptions(screen.getByLabelText('Frente'), 'norte')
    await pessoa.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(entrar).toHaveBeenCalledWith('tecnico', 'norte')
    expect(await screen.findByRole('heading', { name: 'Área técnica' })).toBeInTheDocument()
  })
  it('oferece nova consulta após falha sem inventar usuários', async () => {
    const listar = vi
      .spyOn(sessaoOperacional, 'listar')
      .mockRejectedValueOnce(
        new ErroApi(0, 'O servidor demorou para responder. Tente novamente.', 'REQUEST_TIMEOUT'),
      )
      .mockResolvedValueOnce([])
    montar()
    expect(await screen.findByRole('alert')).toHaveTextContent('O servidor demorou para responder.')
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() => expect(listar).toHaveBeenCalledTimes(2))
    expect(await screen.findByText(/Nenhum usuário ativo cadastrado/)).toBeInTheDocument()
  })
})
