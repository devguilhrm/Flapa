import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { InspecoesTecnicoPagina } from '../presentation/pages/InspecoesTecnicoPagina'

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
