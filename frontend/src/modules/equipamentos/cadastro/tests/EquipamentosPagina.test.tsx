import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cadastroEquipamentos } from '../../../../app/composicao/equipamentos'
import type { Equipamento } from '../domain/dados'
import { filtrosVazios } from '../domain/filtros'
import { FiltrosEquipamentos } from '../presentation/components/filtros/FiltrosEquipamentos'
import { PaginaEquipamentos } from '../presentation/pages/EquipamentosPagina'

const dadosIniciais: Equipamento[] = [
  {
    id: '1',
    frota: 'FL-001',
    patrimonio: 'PAT-001',
    placa: 'ABC1D23',
    numeroSerie: 'SERIE-001',
    fabricante: 'Caterpillar',
    modelo: '320 GC',
    categoria: 'Escavadeira',
    frenteAtual: 'Frente Norte',
    ativo: true,
  },
  {
    id: '2',
    frota: 'FL-002',
    patrimonio: 'PAT-002',
    placa: null,
    numeroSerie: null,
    fabricante: 'Komatsu',
    modelo: 'WA200',
    categoria: 'Carregadeira',
    frenteAtual: null,
    ativo: false,
  },
]

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'demo')
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    },
  })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute('open')
    },
  })
  localStorage.clear()
  localStorage.setItem('flapa-equipamentos-v1', JSON.stringify(dadosIniciais))
  vi.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000001')
})

describe('PaginaEquipamentos', () => {
  it('exibe o resumo e filtra por busca e situação', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)

    expect(screen.getByText('Cadastrados').closest('article')).toHaveTextContent('2')
    expect(screen.getByText('Condição cadastral').closest('article')).toHaveTextContent('1')
    expect(screen.getByText('Fora da lista ativa').closest('article')).toHaveTextContent('1')
    expect(screen.getByText('2 resultados')).toBeInTheDocument()

    await user.type(screen.getByRole('searchbox', { name: /buscar equipamento/i }), 'komatsu')
    expect(screen.getByText('1 resultado')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Abrir FL-001' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir FL-002' })).toBeInTheDocument()

    await user.clear(screen.getByRole('searchbox', { name: /buscar equipamento/i }))
    await user.click(screen.getByRole('button', { name: 'Filtros' }))
    await user.selectOptions(screen.getByLabelText('Situação cadastral'), 'ativos')
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 2000,
    })
    expect(screen.getByRole('button', { name: 'Abrir FL-001' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Abrir FL-002' })).not.toBeInTheDocument()
  })

  it('mostra o estado vazio quando nenhum equipamento corresponde', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)

    await user.type(screen.getByRole('searchbox', { name: /buscar equipamento/i }), 'inexistente')

    expect(screen.getByText(/nenhum equipamento encontrado/i)).toBeInTheDocument()
    expect(screen.getByText('0 resultados')).toBeInTheDocument()
  })

  it('abre e fecha os detalhes do equipamento', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)

    await user.click(screen.getByRole('button', { name: 'Abrir FL-002' }))
    const detalhe = screen.getByRole('complementary', { name: 'Cadastro de FL-002' })
    expect(within(detalhe).getByText('Inativo')).toBeInTheDocument()
    expect(within(detalhe).getByText('Entrada na frota / empresa')).toBeInTheDocument()
    const dataEntrada = detalhe.querySelector('time')!
    expect(dataEntrada.dateTime >= '2025-06-01' && dataEntrada.dateTime <= '2026-06-01').toBe(true)
    expect(within(detalhe).getByText('Data demonstrativa')).toBeInTheDocument()
    expect(within(detalhe).getAllByText('Não informado')).toHaveLength(3)

    await user.click(within(detalhe).getByRole('button', { name: /fechar detalhes/i }))
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
  })

  it('abre, valida e cancela o formulário de cadastro', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)

    await user.click(screen.getByRole('button', { name: 'Novo equipamento' }))
    const dialogo = screen.getByRole('dialog', { name: /novo equipamento/i })
    fireEvent.submit(dialogo.querySelector('form')!)
    expect(screen.getByRole('alert')).toHaveTextContent(
      /preencha frota, fabricante, modelo e categoria/i,
    )

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 2000,
    })
  })

  it('cadastra e normaliza um equipamento e fecha o aviso', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)
    await user.click(screen.getByRole('button', { name: 'Novo equipamento' }))

    await user.type(screen.getByLabelText(/frota \*/i), '  FL-003  ')
    await user.type(screen.getByLabelText(/^placa/i), 'xyz9a99')
    await user.selectOptions(screen.getByLabelText(/categoria \*/i), 'Caminhão')
    await user.type(screen.getByLabelText(/fabricante \*/i), '  Volvo  ')
    await user.type(screen.getByLabelText(/modelo \*/i), '  VM  ')
    await user.selectOptions(screen.getByLabelText(/situação cadastral/i), 'inativo')
    await user.click(screen.getByRole('button', { name: /salvar equipamento/i }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 2000,
    })
    expect(
      screen.getByText('Equipamento cadastrado.').closest('[role="status"]'),
    ).toHaveTextContent(/salvo neste dispositivo/i)
    expect(cadastroEquipamentos.listar().at(-1)).toMatchObject({
      id: '00000000-0000-4000-8000-000000000001',
      frota: 'FL-003',
      placa: 'XYZ9A99',
      fabricante: 'Volvo',
      modelo: 'VM',
      ativo: false,
    })
    expect(screen.getByRole('button', { name: 'Abrir FL-003' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /fechar aviso/i }))
    expect(screen.queryByText('Equipamento cadastrado.')).not.toBeInTheDocument()
  })

  it('recusa duplicidade e edita o cadastro preservando o ID', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)

    await user.click(screen.getByRole('button', { name: 'Novo equipamento' }))
    await user.type(screen.getByLabelText(/frota \*/i), 'fl-001')
    await user.selectOptions(screen.getByLabelText(/categoria \*/i), 'Escavadeira')
    await user.type(screen.getByLabelText(/fabricante \*/i), 'Outro')
    await user.type(screen.getByLabelText(/modelo \*/i), 'Outro')
    await user.click(screen.getByRole('button', { name: /salvar equipamento/i }))
    expect(screen.getByRole('alert')).toHaveTextContent(/número de frota/i)

    await user.click(screen.getByRole('button', { name: /fechar formulário/i }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Abrir FL-001' }))
    await user.click(screen.getByRole('button', { name: /editar cadastro/i }))
    const campoModelo = screen.getByLabelText(/modelo \*/i)
    await user.clear(campoModelo)
    await user.type(campoModelo, '323')
    await user.click(screen.getByRole('button', { name: /salvar equipamento/i }))

    expect(screen.getByText('Cadastro atualizado.')).toBeInTheDocument()
    expect(cadastroEquipamentos.listar()).toHaveLength(2)
    expect(cadastroEquipamentos.buscarPorId('1')?.modelo).toBe('323')
  })

  it('abre pela linha, foca a ficha e devolve foco ao botão da frota', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)
    await user.click(screen.getByText('Caterpillar 320 GC'))
    expect(screen.getByRole('heading', { name: 'FL-001' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Fechar detalhes' }))
    expect(screen.getByRole('button', { name: 'Abrir FL-001' })).toHaveFocus()
  })

  it('limpa filtros sem resultados e retira uma ficha fora do recorte', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)
    await user.click(screen.getByRole('button', { name: 'Abrir FL-001' }))
    await user.click(screen.getByRole('button', { name: 'Filtros' }))
    await user.selectOptions(screen.getByLabelText('Situação cadastral'), 'inativos')
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 2000,
    })
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    await user.type(screen.getByRole('searchbox'), 'inexistente')
    await user.click(
      within(screen.getByRole('region', { name: 'Frota cadastrada' })).getByRole('button', {
        name: 'Limpar filtros',
      }),
    )
    expect(screen.getByText('2 resultados')).toBeInTheDocument()
  })

  it('foca o primeiro campo e restaura foco ao cancelar o diálogo', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)
    const abrir = screen.getByRole('button', { name: 'Novo equipamento' })
    await user.click(abrir)
    expect(screen.getByLabelText(/frota \*/i)).toHaveFocus()
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { bubbles: false, cancelable: true }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 2000,
    })
    expect(abrir).toHaveFocus()
  })

  it('oferece nova tentativa sem apagar os dados quando a leitura falha', async () => {
    const user = userEvent.setup()
    localStorage.setItem('flapa-equipamentos-v1', '{invalido')
    render(<PaginaEquipamentos />)
    expect(screen.getByRole('alert')).toHaveTextContent(/não foi possível carregar/i)
    localStorage.setItem('flapa-equipamentos-v1', JSON.stringify(dadosIniciais))
    await user.click(screen.getByRole('button', { name: 'Carregar novamente' }))
    expect(screen.getByText('2 resultados')).toBeInTheDocument()
  })

  it('mantém a situação dentro do popup e aplica critérios somente ao confirmar', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    const abrir = screen.getByRole('button', { name: 'Filtros' })
    await user.click(abrir)
    const popup = screen.getByRole('dialog', { name: 'Filtros de equipamentos' })
    expect(within(popup).getByLabelText('Frota')).toHaveFocus()
    await user.selectOptions(within(popup).getByLabelText('Modelo'), 'WA200')
    await user.selectOptions(within(popup).getByLabelText('Situação cadastral'), 'inativos')
    expect(screen.getByText('2 resultados')).toBeInTheDocument()
    await user.click(within(popup).getByRole('button', { name: 'Aplicar filtros' }))
    expect(screen.getByText('Aplicando filtros…')).toBeInTheDocument()
    expect(await screen.findByText('Filtros aplicados')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 2000,
    })
    expect(abrir).toHaveFocus()
    expect(screen.getByText('1 resultado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remover filtro Modelo: WA200' })).toBeInTheDocument()
    await user.click(abrir)
    await user.selectOptions(screen.getByLabelText('Frota'), 'FL-001')
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByRole('button', { name: 'Abrir FL-002' })).toBeInTheDocument()
  })

  it('recusa período invertido e descarta rascunho ao fechar com Escape', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)
    await user.click(screen.getByRole('button', { name: 'Filtros' }))
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-12-10' } })
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-12-01' } })
    expect(screen.getByRole('alert')).toHaveTextContent(/data inicial/i)
    expect(screen.getByRole('button', { name: 'Aplicar filtros' })).toBeDisabled()
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Filtros' }))
    expect(screen.getByLabelText('De')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Aplicar filtros' })).toBeEnabled()
  })

  it('abre calendário ao aplicar período e mantém os equipamentos na consulta cadastral', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)
    await user.click(screen.getByRole('button', { name: 'Filtros' }))
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-12-01' } })
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-12-31' } })
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 2000,
    })
    expect(
      screen.getByRole('region', { name: 'Calendário de eventos da frota' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 resultados')).toBeInTheDocument()
    expect(screen.getAllByText('Aguardando integração')).toHaveLength(2)
  })

  it('oferece rolagem nativa focável sem alterar o rascunho dos filtros', async () => {
    const user = userEvent.setup()
    render(<PaginaEquipamentos />)
    await user.click(screen.getByRole('button', { name: 'Filtros' }))
    const popup = screen.getByRole('dialog')
    await user.selectOptions(within(popup).getByLabelText('Modelo'), 'WA200')
    const rolagem = within(popup).getByRole('region', { name: 'Campos dos filtros' })
    rolagem.focus()
    expect(rolagem).toHaveFocus()
    Object.defineProperty(rolagem, 'scrollHeight', { configurable: true, value: 1500 })
    Object.defineProperty(rolagem, 'clientHeight', { configurable: true, value: 500 })
    fireEvent(window, new Event('resize'))
    const barra = within(popup).getByLabelText('Rolar campos dos filtros')
    expect(rolagem.contains(barra)).toBe(false)
    fireEvent.scroll(rolagem, { target: { scrollTop: 450 } })
    expect(barra).toHaveAttribute('aria-valuenow', '450')
    fireEvent.keyDown(barra, { key: 'End' })
    expect(rolagem.scrollTop).toBe(1000)
    vi.spyOn(barra, 'getBoundingClientRect').mockReturnValue(new DOMRect(300, 100, 44, 456))
    let capturado = false
    Object.defineProperties(barra, {
      setPointerCapture: {
        value: () => {
          capturado = true
        },
      },
      hasPointerCapture: { value: () => capturado },
      releasePointerCapture: {
        value: () => {
          capturado = false
        },
      },
    })
    const arrastar = (tipo: string, clientX: number, clientY: number) => {
      fireEvent(
        barra,
        Object.assign(new Event(tipo, { bubbles: true, cancelable: true }), {
          pointerId: 1,
          isPrimary: true,
          button: 0,
          clientX,
          clientY,
        }),
      )
    }
    arrastar('pointerdown', 320, 328)
    expect(rolagem.scrollTop).toBe(500)
    arrastar('pointermove', 900, 328)
    expect(rolagem.scrollTop).toBe(500)
    arrastar('pointermove', 900, 2000)
    expect(rolagem.scrollTop).toBe(1000)
    arrastar('pointermove', -900, -2000)
    expect(rolagem.scrollTop).toBe(0)
    arrastar('pointerup', -900, -2000)
    arrastar('pointermove', 320, 328)
    expect(rolagem.scrollTop).toBe(0)
    expect(within(popup).getByLabelText('Modelo')).toHaveValue('WA200')
    expect(screen.getByText('2 resultados')).toBeInTheDocument()
    expect(popup.querySelector('.t-mslider')).toBeNull()
  })

  it('aceita SVGs nos encaixes e preserva os nomes dos grupos e da categoria', () => {
    render(
      <FiltrosEquipamentos
        equipamentos={dadosIniciais}
        busca=""
        filtros={filtrosVazios}
        aoAplicar={() => {}}
        aoFechar={() => {}}
        icones={{
          identificacao: (
            <svg data-testid="svg-identificacao" viewBox="0 0 24 24">
              <path d="M3 3h18v18H3z" />
            </svg>
          ),
          categoria: (
            <svg data-testid="svg-categoria" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="8" />
            </svg>
          ),
        }}
      />,
    )
    expect(screen.getByRole('group', { name: 'Identificação' })).toBeInTheDocument()
    expect(screen.getByLabelText('Categoria')).toBeInTheDocument()
    expect(
      screen.getByTestId('svg-identificacao').closest('[data-svg-slot="identificacao"]'),
    ).toHaveAttribute('aria-hidden', 'true')
    expect(
      screen.getByTestId('svg-categoria').closest('[data-svg-slot="categoria"]'),
    ).toHaveAttribute('aria-hidden', 'true')
  })
})
