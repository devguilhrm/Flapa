import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sessaoOperacional } from '../../../../app/composicao/sessao'
import { PaginaEquipamentos } from '../presentation/pages/EquipamentosPagina'

const frente = '00000000-0000-0000-0000-000000000503'
const ator = '00000000-0000-0000-0000-000000000501'
type Item = {
  id: string
  fleetNumber: string
  modelId: string
  modelName: string
  categoryId: string
  categoryName: string
  manufacturerId: string
  manufacturerName: string
  workFrontId: string
  workFrontName: string
  active: boolean
  version: number
  assetNumber: string | null
  licensePlate: string | null
  serialNumber: string | null
  qrToken: string | null
  availability?: string
  operation?: string
}
let itens: Item[]
let conflito: boolean
function resposta(body: unknown) {
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
}
beforeEach(async () => {
  vi.stubEnv('VITE_DATA_MODE', 'api')
  itens = []
  conflito = false
  sessionStorage.clear()
  localStorage.clear()
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value() {
      this.setAttribute('open', '')
    },
  })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value() {
      this.removeAttribute('open')
    },
  })
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async (input: string, init?: RequestInit) => {
      const url = new URL(input, 'http://localhost')
      if (url.pathname.endsWith('mvp/directory'))
        return resposta({
          users: [
            {
              id: ator,
              name: 'Gestor',
              role: 'administrador',
              workFronts: [{ id: frente, code: 'MVP', name: 'Frente MVP' }],
            },
          ],
        })
      expect(new Headers(init?.headers).get('X-Actor-Id')).toBe(ator)
      if (url.pathname.endsWith('references/manufacturers'))
        return resposta([{ id: 'fabricante', name: 'Fabricante real' }])
      if (url.pathname.endsWith('references/categories'))
        return resposta([{ id: 'categoria', name: 'Categoria real' }])
      if (url.pathname.endsWith('references/models'))
        return resposta([
          {
            id: 'modelo',
            name: 'Modelo real',
            manufacturerId: 'fabricante',
            categoryId: 'categoria',
          },
        ])
      if (url.pathname.endsWith('/readings'))
        return resposta([
          {
            meter: 'HOUR_METER',
            value: '200.25',
            equipmentId: 'maquina',
            orderId: 'ordem',
            revisionId: 'revisao',
            preparationId: 'preparacao',
            workFrontId: frente,
            observedAt: '2026-12-13T12:00:00Z',
            receivedAt: '2026-12-13T12:01:00Z',
          },
        ])
      if (url.pathname.endsWith('work-fronts'))
        return resposta([{ id: frente, name: 'Frente MVP' }])
      if (url.pathname.endsWith('/allocations') || url.pathname.endsWith('/history'))
        return resposta([])
      if (url.pathname.endsWith('/operational-state') && init?.method === 'POST') {
        const comando = JSON.parse(String(init.body))
        expect(comando).toEqual({
          expectedVersion: 1,
          availability: 'MAINTENANCE',
          reason: 'Revisão planejada',
        })
        itens[0] = { ...itens[0], availability: comando.availability, version: 2 }
        return resposta(itens[0])
      }
      if (url.pathname.endsWith('catalog/equipment') && init?.method === 'POST') {
        if (conflito)
          return new Response(
            JSON.stringify({ code: 'INTEGRITY_CONFLICT', detail: 'Placa já cadastrada.' }),
            { status: 409 },
          )
        const dados = JSON.parse(String(init.body))
        itens.push({
          id: dados.id,
          fleetNumber: dados.fleetNumber,
          modelId: dados.modelId,
          modelName: 'Modelo real',
          categoryId: 'categoria',
          categoryName: 'Categoria real',
          manufacturerId: 'fabricante',
          manufacturerName: 'Fabricante real',
          workFrontId: frente,
          workFrontName: 'Frente MVP',
          active: true,
          version: 1,
          ...dados.identification,
        })
        return new Response(null, { status: 200 })
      }
      if (url.pathname.endsWith('catalog/equipment')) {
        const offset = Number(url.searchParams.get('offset'))
        const limite = Number(url.searchParams.get('limit'))
        const filtrados = itens.filter(
          (item) =>
            !url.searchParams.get('q') || item.fleetNumber.includes(url.searchParams.get('q')!),
        )
        return new Response(JSON.stringify(filtrados.slice(offset, offset + limite)), {
          headers: {
            'X-Total-Count': String(filtrados.length),
            'X-Limit': String(limite),
            'X-Offset': String(offset),
            'X-Has-Next': String(offset + limite < filtrados.length),
          },
        })
      }
      throw new Error(`Chamada inesperada: ${input}`)
    }),
  )
  await sessaoOperacional.entrar(ator, frente)
})
afterEach(() => {
  sessaoOperacional.sair()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})
async function preencher() {
  const pessoa = userEvent.setup()
  render(<PaginaEquipamentos />)
  await screen.findByText('Cadastros do servidor')
  await pessoa.click(screen.getByRole('button', { name: /Novo equipamento/ }))
  await pessoa.type(screen.getByRole('textbox', { name: 'Frota *' }), 'FL-API')
  await pessoa.selectOptions(
    screen.getByRole('combobox', { name: 'Categoria *' }),
    'Categoria real',
  )
  await pessoa.selectOptions(
    screen.getByRole('combobox', { name: 'Fabricante *' }),
    'Fabricante real',
  )
  await pessoa.selectOptions(screen.getByRole('combobox', { name: 'Modelo *' }), 'modelo')
  await pessoa.selectOptions(screen.getByRole('combobox', { name: 'Frente atual' }), frente)
  await pessoa.type(screen.getByRole('textbox', { name: 'Placa' }), 'ABC1D23')
  return pessoa
}
describe('Cadastro web com contrato central', () => {
  it('declara disponibilidade com motivo e mantém operação sem informação', async () => {
    const pessoa = await preencher()
    await pessoa.click(screen.getByRole('button', { name: 'Salvar equipamento' }))
    const ficha = await screen.findByRole('complementary', { name: 'Cadastro de FL-API' })
    const leituras = await screen.findByRole('region', { name: 'Últimas leituras de FL-API' })
    expect(await within(leituras).findByText('200.25 h')).toBeInTheDocument()
    expect(
      within(leituras).getByRole('link', { name: 'Consultar inspeção da leitura' }),
    ).toHaveAttribute('href', '/inspecoes/ordem/checklist?revisaoId=revisao')
    const acoes = screen.getByRole('region', { name: 'Disponibilidade e operação' })
    await pessoa.selectOptions(within(acoes).getByLabelText('Eixo'), 'availability')
    await pessoa.selectOptions(within(acoes).getByLabelText('Novo estado'), 'MAINTENANCE')
    await pessoa.type(within(acoes).getByLabelText('Motivo da alteração'), 'Revisão planejada')
    await pessoa.click(within(acoes).getByRole('button', { name: 'Registrar estado' }))
    expect(await within(ficha).findByText('Em manutenção')).toBeVisible()
    expect(within(ficha).getByText('Operação').nextElementSibling).toHaveTextContent(
      'Não informado',
    )
  })

  it('consulta a busca central após carregar mais de 100 cadastros e resume o recorte filtrado', async () => {
    itens = Array.from({ length: 105 }, (_, indice) => ({
      id: `equip-${indice}`,
      fleetNumber: `FL-${String(indice).padStart(3, '0')}`,
      modelId: 'modelo',
      modelName: 'Modelo real',
      categoryId: 'categoria',
      categoryName: 'Categoria real',
      manufacturerId: 'fabricante',
      manufacturerName: 'Fabricante real',
      workFrontId: frente,
      workFrontName: 'Frente MVP',
      active: indice !== 104,
      version: 1,
      assetNumber: null,
      licensePlate: null,
      serialNumber: null,
      qrToken: null,
    }))
    render(<PaginaEquipamentos />)
    expect(await screen.findByText('105 resultados')).toBeInTheDocument()
    const pessoa = userEvent.setup()
    await pessoa.type(screen.getByRole('searchbox', { name: 'Buscar equipamento' }), 'FL-104')
    await waitFor(() =>
      expect(
        vi
          .mocked(fetch)
          .mock.calls.some(
            ([url]) => new URL(String(url), 'http://localhost').searchParams.get('q') === 'FL-104',
          ),
      ).toBe(true),
    )
    expect(await screen.findByText('1 resultado')).toBeInTheDocument()
    expect(
      [
        ...within(screen.getByRole('region', { name: 'Resumo de equipamentos' })).getAllByText(
          /^[01]$/,
          { selector: '.equip-numero-acessivel' },
        ),
      ].map((item) => item.textContent),
    ).toEqual(['1', '0', '1'])
    await pessoa.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    expect(await screen.findByText('105 resultados')).toBeInTheDocument()
  })
  it('usa referências por ID e só mostra sucesso depois do POST e da consulta central', async () => {
    const pessoa = await preencher()
    await pessoa.click(screen.getByRole('button', { name: 'Salvar equipamento' }))
    expect(await screen.findByText('Cadastro confirmado no servidor.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const chamada = vi.mocked(fetch).mock.calls.find(([, init]) => init?.method === 'POST')
    expect(JSON.parse(String(chamada?.[1]?.body))).toMatchObject({
      modelId: 'modelo',
      workFrontId: frente,
      identification: { licensePlate: 'ABC1D23' },
    })
    expect(screen.getByRole('heading', { name: 'FL-API' })).toBeInTheDocument()
    expect(localStorage.getItem('flapa-equipamentos-v1')).toBeNull()
  })
  it('mantém edição e modal quando o servidor recusa duplicidade', async () => {
    conflito = true
    const pessoa = await preencher()
    await pessoa.click(screen.getByRole('button', { name: 'Salvar equipamento' }))
    expect(await screen.findByText('Placa já cadastrada.')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Frota *' })).toHaveValue('FL-API')
    expect(screen.queryByText('Cadastro confirmado no servidor.')).not.toBeInTheDocument()
  })
  it('usa UUID no filtro de modelo em vez de escolher pelo primeiro nome encontrado', async () => {
    render(<PaginaEquipamentos />)
    await screen.findByText('Cadastros do servidor')
    const pessoa = userEvent.setup()
    await pessoa.click(screen.getByRole('button', { name: 'Filtros' }))
    const modelo = within(screen.getByRole('dialog')).getByRole('combobox', {
      name: 'Modelo',
    })
    expect(within(modelo).getByRole('option', { name: 'Modelo real' })).toHaveValue('modelo')
  })
})

it('envia ano e código interno opcionais sem transformar a série física', async () => {
  const pessoa = await preencher()
  await pessoa.type(screen.getByRole('spinbutton', { name: 'Ano de fabricação' }), '2020')
  await pessoa.type(
    screen.getByRole('textbox', { name: 'Código interno' }),
    'Frente A / máquina 001',
  )
  await pessoa.type(screen.getByRole('textbox', { name: 'Identificador QR' }), 'QR-MAQUINA-001')
  await pessoa.type(screen.getByRole('textbox', { name: 'Número de série' }), 'SERIE-FISICA')
  await pessoa.click(screen.getByRole('button', { name: 'Salvar equipamento' }))
  expect(await screen.findByText('Cadastro confirmado no servidor.')).toBeInTheDocument()
  const chamada = vi.mocked(fetch).mock.calls.find(([, init]) => init?.method === 'POST')
  expect(JSON.parse(String(chamada?.[1]?.body)).identification).toMatchObject({
    qrToken: 'QR-MAQUINA-001',
    manufactureYear: 2020,
    internalCode: 'Frente A / máquina 001',
    serialNumber: 'SERIE-FISICA',
  })
})
