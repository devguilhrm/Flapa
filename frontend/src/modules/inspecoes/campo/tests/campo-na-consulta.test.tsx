import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { operacoesSessao } from '../../../../app/composicao/sessao'
import { configurarContextoLocal } from '../../../../lib/contexto-local'
import { PaginaInspecoes } from '../../registros/presentation/pages/InspecoesPagina'
import { estadoInicialCampo } from '../infrastructure/exemplos'
import { chaveInspecaoCampo } from '../infrastructure/repositorio-local'
import { PaginaInspecaoCampo } from '../presentation/pages/PaginaInspecaoCampo'

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'demo')
  configurarContextoLocal(null)
  localStorage.clear()
  sessionStorage.clear()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
})
afterEach(() => {
  configurarContextoLocal(null)
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

function renderizar(caminho = '/inspecao-campo') {
  return render(
    <MemoryRouter
      initialEntries={[caminho]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route path="/inspecao-campo" element={<PaginaInspecaoCampo />} />
        <Route path="/inspecoes" element={<PaginaInspecoes perfil="administrador" />} />
      </Routes>
    </MemoryRouter>,
  )
}

function registroCampo() {
  const lista = screen.getByRole('group', { name: 'Resultados de inspeções' })
  const codigo = within(lista).getByText('INS-0042')
  const card = codigo.closest('article')
  if (!card) throw new Error('Registro de campo ausente na consulta')
  return within(card)
}

it('mostra o preenchimento salvo na consulta administrativa e permite retomá-lo', async () => {
  const usuario = userEvent.setup()
  renderizar()
  await usuario.click(screen.getByRole('button', { name: 'Selecionar EQ-042' }))
  await usuario.click(screen.getByRole('button', { name: 'Iniciar inspeção' }))
  await usuario.click(screen.getByRole('button', { name: 'Salvar e sair' }))
  expect(registroCampo().getByText('Em andamento')).toBeInTheDocument()
  expect(registroCampo().getByText('EQ-042')).toBeInTheDocument()
  expect(registroCampo().getByText(/demonstrativo local/i)).toBeInTheDocument()
  await usuario.click(registroCampo().getByRole('link', { name: 'Abrir inspeção de campo' }))
  expect(screen.getByRole('heading', { name: 'Preencher checklist' })).toBeInTheDocument()
})

it('recupera confirmação legada ao trocar de perfil e recarregar sem duplicar o registro', async () => {
  const estado = estadoInicialCampo()
  estado.etapa = 'revisao'
  localStorage.setItem(chaveInspecaoCampo, JSON.stringify(estado))
  operacoesSessao.entrar('tecnico@flapa.local', 'Tecnico@FLAPA2026!')
  const usuario = userEvent.setup()
  const campo = renderizar()
  await usuario.click(screen.getByRole('checkbox', { name: /revisei e confirmo/i }))
  await usuario.click(screen.getByRole('button', { name: 'Confirmar inspeção' }))
  expect(screen.getByRole('heading', { name: 'Inspeção salva' })).toBeInTheDocument()
  campo.unmount()
  operacoesSessao.sair()
  operacoesSessao.entrar('admin@flapa.local', 'Admin@FLAPA2026!')
  const consulta = renderizar('/inspecoes')
  expect(registroCampo().getByText('Aguardando validação')).toBeInTheDocument()
  consulta.unmount()
  renderizar('/inspecoes')
  expect(registroCampo().getByText('Aguardando validação')).toBeInTheDocument()
  expect(registroCampo().getAllByText('INS-0042')).toHaveLength(1)
})

it.each(['selecao', 'preparo'] as const)('não lista uma inspeção na etapa %s', (etapa) => {
  localStorage.setItem(chaveInspecaoCampo, JSON.stringify({ ...estadoInicialCampo(), etapa }))
  renderizar('/inspecoes')
  const lista = screen.getByRole('group', { name: 'Resultados de inspeções' })
  expect(within(lista).queryByText('INS-0042')).not.toBeInTheDocument()
})

it('inicia outra inspeção vazia e preserva duas confirmações independentes na consulta', async () => {
  const anterior = {
    ...estadoInicialCampo(),
    etapa: 'conclusao',
    confirmadoEm: '2026-12-30T10:00:00Z',
  }
  localStorage.setItem(chaveInspecaoCampo, JSON.stringify(anterior))
  const usuario = userEvent.setup()
  const campo = renderizar()
  await usuario.click(screen.getByRole('button', { name: 'Nova inspeção' }))
  expect(screen.getByRole('heading', { name: 'Selecionar equipamento' })).toBeInTheDocument()
  await usuario.click(screen.getByRole('button', { name: 'Selecionar EQ-042' }))
  expect(screen.getByRole('textbox', { name: 'Horímetro atual (h)' })).toHaveValue('')
  await usuario.type(screen.getByRole('textbox', { name: 'Horímetro atual (h)' }), '3300')
  await usuario.click(screen.getByRole('button', { name: 'Iniciar inspeção' }))
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  expect(screen.queryByRole('button', { name: 'Editar ocorrência' })).not.toBeInTheDocument()
  for (const resposta of screen.getAllByRole('button', { name: 'Conforme' })) {
    await usuario.click(resposta)
  }
  await usuario.click(screen.getByRole('button', { name: 'Revisar inspeção' }))
  expect(screen.getByRole('checkbox', { name: /revisei e confirmo/i })).not.toBeChecked()
  await usuario.click(screen.getByRole('checkbox', { name: /revisei e confirmo/i }))
  await usuario.click(screen.getByRole('button', { name: 'Confirmar inspeção' }))
  const novoCodigo = document.getElementById('campo-comprovante-titulo')!.textContent!
  expect(novoCodigo).not.toBe('INS-0042')
  campo.unmount()
  const consulta = renderizar('/inspecoes')
  const lista = screen.getByRole('group', { name: 'Resultados de inspeções' })
  expect(within(lista).getAllByText('INS-0042')).toHaveLength(1)
  expect(within(lista).getAllByText(novoCodigo)).toHaveLength(1)
  await usuario.click(registroCampo().getByRole('link', { name: 'Abrir inspeção de campo' }))
  expect(document.getElementById('campo-comprovante-titulo')).toHaveTextContent('INS-0042')
  await usuario.click(screen.getByRole('button', { name: 'Consultar resumo' }))
  expect(screen.getByRole('dialog')).toHaveTextContent('O alarme de ré não emitiu som')
  consulta.unmount()
  renderizar()
  expect(document.getElementById('campo-comprovante-titulo')).toHaveTextContent(novoCodigo)
})

it('conserva a inspeção anterior quando o navegador recusa iniciar outra', async () => {
  localStorage.setItem(
    chaveInspecaoCampo,
    JSON.stringify({
      ...estadoInicialCampo(),
      etapa: 'conclusao',
      confirmadoEm: '2026-12-30T10:00:00Z',
    }),
  )
  renderizar()
  const salvo = localStorage.getItem(chaveInspecaoCampo)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Armazenamento indisponível')
  })
  await userEvent.setup().click(screen.getByRole('button', { name: 'Nova inspeção' }))
  expect(screen.getByRole('alert')).toHaveTextContent(/não foi possível iniciar/i)
  expect(screen.getByRole('heading', { name: 'Inspeção salva' })).toBeInTheDocument()
  expect(localStorage.getItem(chaveInspecaoCampo)).toBe(salvo)
})
