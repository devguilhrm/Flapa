import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { PaginaChecklist } from '../presentation/pages/ChecklistPagina'
import { useChecklist } from '../presentation/hooks/useChecklist'

vi.mock('../presentation/hooks/useChecklist')

it('mantém o salvamento explícito acessível no modo integrado com o painel por perguntas', async () => {
  const salvar = vi.fn()
  vi.mocked(useChecklist).mockReturnValue({
    modelo: { id: 'modelo', nome: 'Inspeção central', categoria: 'Trator', grupos: [] },
    itens: [],
    equipamentos: [],
    respostas: {},
    respondidos: 0,
    progresso: 0,
    modoDemo: false,
    salvando: false,
    aviso: '',
    erroSalvamento: '',
    dadosApi: {
      inspecao: { equipamento: 'Máquina central' },
      revisao: { podeEditar: true, status: 'RASCUNHO' },
    },
    salvarRascunho: salvar,
  } as unknown as ReturnType<typeof useChecklist>)
  render(<PaginaChecklist />)
  await userEvent.setup().click(screen.getByRole('button', { name: 'Salvar rascunho' }))
  expect(salvar).toHaveBeenCalledOnce()
})
