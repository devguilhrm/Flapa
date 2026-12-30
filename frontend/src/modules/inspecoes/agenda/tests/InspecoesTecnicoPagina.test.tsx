import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InspecoesTecnicoPagina } from '../presentation/pages/InspecoesTecnicoPagina'
import { estadoInicialCampo } from '../../campo/infrastructure/exemplos'
import { chaveInspecaoCampo } from '../../campo/infrastructure/repositorio-local'
import { within } from '@testing-library/react'

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'demo')
  localStorage.clear()
})
afterEach(() => vi.unstubAllEnvs())

function montar() {
  return render(
    <MemoryRouter>
      <InspecoesTecnicoPagina nomeUsuario="Técnico FLAPA" />
    </MemoryRouter>,
  )
}

describe('programação do técnico', () => {
  it('oferece histórico de confirmações de campo além da agenda', () => {
    const confirmado = { ...estadoInicialCampo(), etapa: 'conclusao', confirmadoEm: '2026-12-30T10:00:00Z' }
    localStorage.setItem(chaveInspecaoCampo, JSON.stringify(confirmado))
    montar()
    const historico = screen.getByRole('region', { name: 'Histórico de inspeções' })
    expect(within(historico).getByText('INS-0042')).toBeInTheDocument()
    expect(within(historico).getByRole('link', { name: 'Consultar INS-0042' })).toHaveAttribute('href', '/inspecao-campo?inspecaoId=campo-local')
    expect(within(historico).getByText(/envio pendente/i)).toBeInTheDocument()
  })
  it('explica quando não há tarefa atribuída no dispositivo', async () => {
    montar()
    expect(await screen.findByText('Nenhuma inspeção atribuída para hoje.')).toBeInTheDocument()
    expect(
      screen.getByText(/agende a tarefa para Técnico FLAPA neste dispositivo/),
    ).toBeInTheDocument()
  })

  it('mostra falha de leitura e permite tentar novamente', async () => {
    localStorage.setItem('flapa-agenda-v1', '{inválido')
    montar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível ler a agenda.')
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument()
  })
})
