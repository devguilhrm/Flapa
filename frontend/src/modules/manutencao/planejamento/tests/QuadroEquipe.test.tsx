import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QuadroEquipe } from '../presentation/components/QuadroEquipe'

describe('quadro da equipe', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('recolhe uma faixa inteira e preserva o estado independente da tag do compromisso', async () => {
    const usuario = userEvent.setup()
    render(
      <QuadroEquipe
        dias={['2026-12-03']}
        mantenedores={[{ id: 'ana', nome: 'Ana', especialidade: 'Elétrica' }]}
        ordens={[
          {
            id: '1',
            mantenedorId: 'ana',
            equipamento: 'EQ-1',
            atividade: 'Revisão',
            inicio: '2026-12-03T08:15',
            fim: '2026-12-03T09:15',
            origem: 'local',
          },
        ]}
        inspecoes={[]}
        mover={() => true}
        remover={() => true}
      />,
    )
    const tag = screen.getByRole('button', { name: 'Detalhes de EQ-1, 08:15–09:15' })
    await usuario.click(tag)
    expect(tag).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Editar EQ-1' })).not.toBeInTheDocument()

    const faixa = within(screen.getByRole('rowheader', { name: '08:00' })).getByRole('button')
    await usuario.click(faixa)
    expect(
      screen.getByText('1 em agenda', { selector: 'tr[data-faixa="08:00"] span' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    await usuario.click(faixa)
    const tagReaberta = screen.getByRole('button', { name: 'Detalhes de EQ-1, 08:15–09:15' })
    expect(tagReaberta).toHaveAttribute('aria-expanded', 'false')
    await usuario.click(tagReaberta)
    expect(screen.getByRole('button', { name: 'Editar EQ-1' })).toBeVisible()
  })

  it('ajusta a coluna pelo teclado sem retirar o foco do divisor', async () => {
    const usuario = userEvent.setup()
    render(
      <QuadroEquipe
        dias={['2026-12-03']}
        mantenedores={[]}
        ordens={[]}
        inspecoes={[]}
        mover={() => true}
        remover={() => true}
      />,
    )
    const divisor = screen.getByRole('separator', { name: 'Largura da coluna de horários' })
    divisor.focus()
    await usuario.keyboard('{ArrowRight}')
    expect(divisor).toHaveAttribute('aria-valuenow', '92')
    await usuario.keyboard('{End}{ArrowRight}')
    expect(divisor).toHaveAttribute('aria-valuenow', '128')
    expect(divisor).toHaveFocus()
  })
  it('filtra compromissos e sugestões pelo responsável e mantém horários fora da janela padrão', async () => {
    const usuario = userEvent.setup()
    render(
      <QuadroEquipe
        dias={['2026-12-03']}
        mantenedores={[
          { id: 'ana', nome: 'Ana', especialidade: 'Elétrica' },
          { id: 'bia', nome: 'Bia', especialidade: 'Mecânica' },
        ]}
        ordens={[
          {
            id: '1',
            mantenedorId: 'ana',
            equipamento: 'EQ-ANA',
            atividade: 'Reparo cedo',
            inicio: '2026-12-03T06:30',
            fim: '2026-12-03T07:30',
            origem: 'local',
          },
          {
            id: '2',
            mantenedorId: 'bia',
            equipamento: 'EQ-BIA',
            atividade: 'Reparo tarde',
            inicio: '2026-12-03T19:00',
            fim: '2026-12-03T20:00',
            origem: 'local',
          },
        ]}
        inspecoes={[]}
        mover={() => true}
        remover={() => true}
      />,
    )
    expect(screen.getByRole('rowheader', { name: '06:00' })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: '19:00' })).toBeInTheDocument()
    await usuario.selectOptions(screen.getByLabelText('Responsável'), 'ordem:ana')
    expect(screen.queryByText('EQ-BIA')).not.toBeInTheDocument()
    expect(screen.getByRole('article')).toHaveTextContent('EQ-ANA')
    await usuario.click(
      screen.getByRole('button', { name: 'Profissionais disponíveis das 08:00–09:00' }),
    )
    expect(screen.getByRole('region', { name: 'Sugestões de profissionais' })).toHaveTextContent(
      'Ana',
    )
    expect(
      screen.getByRole('region', { name: 'Sugestões de profissionais' }),
    ).not.toHaveTextContent('Bia')
  })

  it('sugere profissionais do setor livres durante a janela completa', async () => {
    vi.stubEnv('VITE_DATA_MODE', 'demo')
    const usuario = userEvent.setup()
    render(
      <QuadroEquipe
        dias={['2026-12-03']}
        mantenedores={[
          { id: 'ana', nome: 'Ana', especialidade: 'Mecânica' },
          { id: 'bia', nome: 'Bia', especialidade: 'Mecânica' },
          { id: 'caio', nome: 'Caio', especialidade: 'Hidráulica' },
        ]}
        ordens={[
          {
            id: '1',
            mantenedorId: 'bia',
            equipamento: 'EQ-1',
            atividade: 'Reparo',
            inicio: '2026-12-03T08:30',
            fim: '2026-12-03T09:30',
            origem: 'local',
          },
        ]}
        inspecoes={[]}
        mover={() => true}
        remover={() => true}
      />,
    )
    await usuario.selectOptions(screen.getByLabelText('Setor'), 'Mecânica')
    const janela = screen.getByRole('button', { name: 'Profissionais disponíveis das 08:00–09:00' })
    await usuario.hover(janela)
    const popup = screen.getByRole('region', { name: 'Sugestões de profissionais' })
    expect(popup).toHaveTextContent('Ana')
    expect(popup).not.toHaveTextContent('Bia')
    expect(popup).not.toHaveTextContent('Caio')
    await usuario.click(janela)
    await usuario.tab()
    await usuario.keyboard('{Enter}')
    const dialogo = screen.getByRole('dialog', { name: 'Agendar inspeção' })
    expect(dialogo).not.toHaveTextContent('Não foi possível carregar')
    expect(screen.getByLabelText('Inspetor')).toHaveValue('Ana')
    expect(within(dialogo).getByLabelText('Horário')).toHaveValue('08:00')
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))
    await usuario.hover(janela)
    janela.focus()
    await usuario.keyboard('{Escape}')
    expect(
      screen.queryByRole('region', { name: 'Sugestões de profissionais' }),
    ).not.toBeInTheDocument()
    expect(janela).toHaveFocus()
  })

  it('abre a pilha completa de disponíveis e deixa fechar pelo teclado dentro da pilha', async () => {
    const usuario = userEvent.setup()
    const mantenedores = ['Ana', 'Bia', 'Caio', 'Dani'].map((nome) => ({
      id: nome,
      nome,
      especialidade: 'Mecânica',
    }))
    render(
      <QuadroEquipe
        dias={['2026-12-03']}
        mantenedores={mantenedores}
        ordens={[]}
        inspecoes={[]}
        mover={() => true}
        remover={() => true}
      />,
    )
    const janela = screen.getByRole('button', { name: 'Profissionais disponíveis das 08:00–09:00' })
    janela.focus()
    const pilha = within(await screen.findByRole('region', { name: 'Sugestões de profissionais' }))
    expect(pilha.getAllByRole('button')).toHaveLength(4)
    await usuario.tab()
    expect(pilha.getByRole('button', { name: /Ana/ })).toHaveFocus()
    await usuario.keyboard('{Escape}')
    expect(janela).toHaveFocus()
    expect(janela).toHaveAttribute('aria-expanded', 'false')
  })

  it('mostra horas laterais e move para a faixa indicada preservando o responsável', () => {
    const mover = vi.fn(() => true)
    const { container } = render(
      <QuadroEquipe
        dias={['2026-12-03', '2026-12-04']}
        mantenedores={[
          { id: 'ana', nome: 'Ana', especialidade: 'Elétrica' },
          { id: 'bia', nome: 'Bia', especialidade: 'Mecânica' },
        ]}
        ordens={[
          {
            id: '1',
            mantenedorId: 'ana',
            equipamento: 'EQ-1',
            atividade: 'Reparo',
            inicio: '2026-12-03T08:30',
            fim: '2026-12-03T11:30',
            origem: 'local',
          },
        ]}
        inspecoes={[]}
        mover={mover}
        remover={() => true}
      />,
    )
    expect(screen.getByRole('columnheader', { name: 'Horário' })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: '09:00' })).toBeInTheDocument()
    expect(screen.getByText('08:30–11:30')).toBeInTheDocument()
    expect(screen.getAllByText('Em curso até 11:30')).toHaveLength(3)
    const cartao = screen.getByRole('article')
    expect(cartao).toHaveTextContent('Ana')
    const dados = { setData: vi.fn(), effectAllowed: '', dropEffect: '' }
    const destino = container.querySelector('td[data-dia="2026-12-04"][data-hora="14:00"]')
    if (!destino) throw new Error('Destino ausente')
    fireEvent.dragStart(cartao, { dataTransfer: dados })
    fireEvent.dragOver(destino, { dataTransfer: dados })
    expect(screen.getByText('Soltar às 14:00')).toBeInTheDocument()
    expect(destino).toHaveAttribute('data-destino', 'true')
    expect(mover).not.toHaveBeenCalled()
    fireEvent.drop(destino, { dataTransfer: dados })
    expect(mover).toHaveBeenCalledWith('1', '2026-12-04T14:00', false)
    expect(destino).toHaveAttribute('data-destino', 'false')
  })

  it('destaca realizada e permite mover uma ordem por horário exato', async () => {
    const usuario = userEvent.setup()
    const mover = vi.fn(() => true)
    render(
      <QuadroEquipe
        dias={['2026-12-03']}
        mantenedores={[{ id: 'ana', nome: 'Ana', especialidade: 'Elétrica' }]}
        ordens={[
          {
            id: '1',
            mantenedorId: 'ana',
            equipamento: 'EQ-1',
            atividade: 'Reparo',
            inicio: '2026-12-03T08:00',
            fim: '2026-12-03T09:00',
            origem: 'local',
          },
        ]}
        inspecoes={[
          {
            id: '2',
            frota: 'EQ-2',
            equipamento: 'Teste',
            categoria: 'Teste',
            inspetor: 'Ana',
            frente: 'Norte',
            checklist: 'Inspeção',
            duracaoMinutos: 30,
            programadaPara: '2026-12-03T10:00:00-03:00',
            situacao: 'ATENDIDA',
          },
        ]}
        mover={mover}
        remover={() => true}
      />,
    )
    expect(screen.getByText('EQ-2').closest('article')).toHaveAttribute('data-concluida', 'true')
    expect(screen.getByText('10:30–11:00')).toBeInTheDocument()
    expect(screen.queryByText(/min\/inspeção|sem média|Norte/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mover EQ-2' })).not.toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'Mover EQ-1' }))
    fireEvent.change(screen.getByLabelText('Novo início'), {
      target: { value: '2026-12-03T14:30' },
    })
    await usuario.click(screen.getByRole('button', { name: 'Salvar horário' }))
    expect(mover).toHaveBeenCalledWith('1', '2026-12-03T14:30', false)
  })

  it('move por toque para a célula horária mesmo quando a atividade dura várias horas', () => {
    const mover = vi.fn(() => true)
    const { container } = render(
      <QuadroEquipe
        dias={['2026-12-03']}
        mantenedores={[{ id: 'ana', nome: 'Ana', especialidade: 'Elétrica' }]}
        ordens={[
          {
            id: '1',
            mantenedorId: 'ana',
            equipamento: 'EQ-1',
            atividade: 'Reparo',
            inicio: '2026-12-03T08:00',
            fim: '2026-12-03T11:00',
            origem: 'local',
          },
        ]}
        inspecoes={[]}
        mover={mover}
        remover={() => true}
      />,
    )
    const gatilho = screen.getByRole('button', { name: 'Arrastar EQ-1' })
    const destino = container.querySelector('td[data-hora="14:00"]')
    gatilho.setPointerCapture = vi.fn()
    const descritorOriginal = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')
    Object.defineProperty(document, 'elementFromPoint', {
      configurable: true,
      value: () => destino,
    })
    try {
      for (const tipo of ['pointerdown', 'pointermove', 'pointerup']) {
        const evento = new MouseEvent(tipo, { bubbles: true, clientX: 100, clientY: 200 })
        Object.defineProperties(evento, {
          pointerType: { value: 'touch' },
          pointerId: { value: 1 },
        })
        fireEvent(gatilho, evento)
      }
      expect(mover).toHaveBeenCalledWith('1', '2026-12-03T14:00', false)
    } finally {
      if (descritorOriginal) Object.defineProperty(document, 'elementFromPoint', descritorOriginal)
      else Reflect.deleteProperty(document, 'elementFromPoint')
    }
  })
})
