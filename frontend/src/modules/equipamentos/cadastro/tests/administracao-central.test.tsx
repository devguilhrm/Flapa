import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { PaginaEquipamentos } from '../presentation/pages/EquipamentosPagina'
import { cadastroCentralEquipamentos } from '../../../../app/composicao/equipamentos'
vi.mock('../../../../app/composicao/sessao', () => ({
  modoDemonstracao: () => false,
  sessaoOperacional: { atual: () => ({ frenteId: 'frente' }) },
}))
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
it('cadastra frente pela tela e conserva UUID e conteúdo ao reenviar resposta perdida', async () => {
  vi.spyOn(cadastroCentralEquipamentos, 'consultar').mockResolvedValue({
    equipamentos: [],
    referencias: { fabricantes: [], categorias: [], modelos: [], frentes: [] },
  })
  const posts: unknown[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        posts.push(JSON.parse(String(init.body)))
        if (posts.length === 1) throw new TypeError('ACK perdido')
        return new Response(null, { status: 200 })
      }
      return new Response('[]')
    }),
  )
  render(<PaginaEquipamentos />)
  const pessoa = userEvent.setup()
  await pessoa.click(await screen.findByText('Gerenciar usuários e frentes'))
  await pessoa.selectOptions(screen.getByLabelText('Operação administrativa'), 'frente')
  await pessoa.type(screen.getByLabelText('Nome da frente'), 'Frente central')
  await pessoa.type(screen.getByLabelText('Código da frente'), 'NOVA')
  await pessoa.click(screen.getByRole('button', { name: 'Confirmar cadastro' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Verifique a conexão')
  await pessoa.click(screen.getByRole('button', { name: 'Reenviar mesmo comando' }))
  expect(await screen.findByText('Operação confirmada no servidor.')).toBeInTheDocument()
  expect(posts).toHaveLength(2)
  expect(posts[0]).toEqual(posts[1])
  expect(screen.getByText((posts[0] as { id: string }).id)).toBeInTheDocument()
})

it('avisa o consumidor depois do cadastro confirmado', async () => {
  const { AdministracaoOperacional } = await import(
    '../../../acessos/api/presentation/AdministracaoOperacional'
  )
  const atualizar = vi.fn()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'POST' ? new Response(null, { status: 200 }) : new Response('[]'),
    ),
  )
  render(<AdministracaoOperacional aoSalvar={atualizar} />)
  const pessoa = userEvent.setup()
  await pessoa.click(screen.getByText('Gerenciar usuários e frentes'))
  await pessoa.type(screen.getByLabelText('Nome da frente'), 'Nova frente')
  await pessoa.type(screen.getByLabelText('Código da frente'), 'NF')
  await pessoa.click(screen.getByRole('button', { name: 'Confirmar cadastro' }))
  expect(await screen.findByText('Operação confirmada no servidor.')).toBeInTheDocument()
  expect(atualizar).toHaveBeenCalledOnce()
})
