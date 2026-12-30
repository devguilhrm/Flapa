import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { estadoInicialCampo } from '../infrastructure/exemplos'
import { chaveInspecaoCampo } from '../infrastructure/repositorio-local'
import { PaginaInspecaoCampo } from '../presentation/pages/PaginaInspecaoCampo'
import { IDBFactory } from 'fake-indexeddb'
import { pngInspecao, mp4Inspecao } from '../../../../test/inspection-media'

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'demo')
  localStorage.clear()
  vi.stubGlobal('indexedDB', new IDBFactory())
  let proximaUrl = 0
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = vi.fn(() => `blob:teste-${++proximaUrl}`)
    static revokeObjectURL = vi.fn()
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function editar() {
  localStorage.setItem(chaveInspecaoCampo, JSON.stringify({ ...estadoInicialCampo(), etapa: 'checklist' }))
  const pagina = render(<MemoryRouter><PaginaInspecaoCampo /></MemoryRouter>)
  const usuario = userEvent.setup({ applyAccept: false })
  await usuario.click(screen.getByRole('button', { name: 'Editar ocorrência' }))
  return { usuario, pagina, entrada: screen.getByLabelText('Adicionar foto ou vídeo') }
}

it('oferece prévia e remoção para a foto selecionada', async () => {
  const { usuario, entrada } = await editar()
  await usuario.upload(entrada, new File([pngInspecao], 'foto.png', { type: 'image/png' }))
  expect(await screen.findByRole('button', { name: 'Visualizar foto.png' })).toBeInTheDocument()
  await usuario.click(screen.getByRole('button', { name: 'Remover foto.png' }))
  expect(screen.queryByText('foto.png')).not.toBeInTheDocument()
})

it('visualiza foto e vídeo após salvar e reabrir e libera as URLs temporárias', async () => {
  const { usuario, entrada, pagina } = await editar()
  await usuario.upload(entrada, [new File([pngInspecao], 'foto.png', { type: 'image/png' }), new File([mp4Inspecao], 'video.mp4', { type: 'video/mp4' })])
  await screen.findByRole('button', { name: 'Visualizar video.mp4' })
  await usuario.click(screen.getByRole('button', { name: 'Salvar ocorrência' }))
  await usuario.click(screen.getByRole('button', { name: 'Editar ocorrência' }))
  await usuario.click(screen.getByRole('button', { name: 'Visualizar foto.png' }))
  expect(await screen.findByRole('img', { name: 'Evidência foto.png' })).toHaveAttribute('src', 'blob:teste-1')
  await usuario.click(screen.getByRole('button', { name: 'Visualizar video.mp4' }))
  expect(await screen.findByLabelText('Vídeo video.mp4')).toHaveAttribute('controls')
  pagina.unmount()
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2)
  render(<MemoryRouter><PaginaInspecaoCampo /></MemoryRouter>)
  await usuario.click(screen.getByRole('button', { name: 'Editar ocorrência' }))
  expect(screen.getByRole('button', { name: 'Visualizar foto.png' })).toBeInTheDocument()
})

it('remover e voltar sem alterar conserva a evidência anterior; salvar retira somente a selecionada', async () => {
  const { usuario, entrada } = await editar()
  await usuario.upload(entrada, [new File([pngInspecao], 'foto.png', { type: 'image/png' }), new File([pngInspecao], 'foto.png', { type: 'image/png' })])
  await screen.findAllByRole('button', { name: 'Remover foto.png' })
  await usuario.click(screen.getByRole('button', { name: 'Salvar ocorrência' }))
  await usuario.click(screen.getByRole('button', { name: 'Editar ocorrência' }))
  await usuario.click(screen.getAllByRole('button', { name: 'Remover foto.png' })[0])
  await usuario.click(screen.getByRole('button', { name: 'Voltar sem alterar' }))
  await usuario.click(screen.getByRole('button', { name: 'Editar ocorrência' }))
  expect(screen.getAllByRole('button', { name: 'Remover foto.png' })).toHaveLength(2)
  await usuario.click(screen.getAllByRole('button', { name: 'Remover foto.png' })[0])
  await usuario.click(screen.getByRole('button', { name: 'Salvar ocorrência' }))
  await usuario.click(screen.getByRole('button', { name: 'Editar ocorrência' }))
  expect(screen.getAllByRole('button', { name: 'Remover foto.png' })).toHaveLength(1)
  await usuario.click(screen.getByRole('button', { name: 'Visualizar foto.png' }))
  expect(await screen.findByRole('img', { name: 'Evidência foto.png' })).toBeInTheDocument()
})

it('rejeita arquivo acima de 10 MiB sem adicioná-lo', async () => {
  const { usuario, entrada } = await editar()
  const arquivo = new File(['x'], 'grande.mp4', { type: 'video/mp4' })
  Object.defineProperty(arquivo, 'size', { value: 10 * 1024 * 1024 + 1 })
  await usuario.upload(entrada, arquivo)
  expect(await screen.findByRole('alert')).toHaveTextContent(/10 MiB/)
  expect(screen.queryByRole('button', { name: 'Remover grande.mp4' })).not.toBeInTheDocument()
})
