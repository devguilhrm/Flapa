import { act, fireEvent, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  PainelRespostas,
  type ControlePainelRespostas,
} from '../presentation/components/PainelRespostas'

const { concluirAnimacoes } = vi.hoisted(() => ({ concluirAnimacoes: [] as (() => void)[] }))

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: () => false,
  animate: () => {
    const promessa = new Promise<void>((concluir) => concluirAnimacoes.push(concluir))
    return Object.assign(promessa, { stop: vi.fn() })
  },
}))

function Exemplo({ aoNavegar = vi.fn() }) {
  const controle = useRef<ControlePainelRespostas>(null)
  const [grupo, selecionarGrupo] = useState(0)
  return (
    <>
      <PainelRespostas
        controle={controle}
        id={String(grupo)}
        direcao={1}
        podeVoltar={grupo > 0}
        podeAvancar={grupo < 2}
        navegar={() => selecionarGrupo((atual) => atual + 1)}
      >
        <p>Grupo {grupo + 1}</p>
      </PainelRespostas>
      <button
        onClick={() =>
          controle.current?.trocar(1, () => {
            aoNavegar()
            selecionarGrupo((atual) => atual + 1)
          })
        }
      >
        Próximo grupo
      </button>
    </>
  )
}

beforeEach(() => {
  concluirAnimacoes.length = 0
})

describe('Transição acionada por botão', () => {
  it('conclui o arrasto antes de trocar a pergunta e mantém a nova entrada protegida', async () => {
    render(<Exemplo />)
    const pergunta = screen.getByText('Grupo 1')
    const painel = pergunta.closest('.check-panel-viewport')!
    for (const [tipo, clientX] of [
      ['pointerdown', 240],
      ['pointermove', 140],
      ['pointerup', 140],
    ] as const) {
      const evento = new MouseEvent(tipo, {
        bubbles: true,
        cancelable: true,
        clientX,
        clientY: 100,
      })
      Object.defineProperty(evento, 'pointerId', { value: 1 })
      fireEvent(pergunta, evento)
    }
    expect(painel).toHaveAttribute('data-phase', 'exiting')
    expect(screen.getByText('Grupo 1')).toBeInTheDocument()
    await act(async () => concluirAnimacoes.splice(0).forEach((concluir) => concluir()))
    expect(screen.getByText('Grupo 2')).toBeInTheDocument()
    expect(painel).toHaveAttribute('data-phase', 'entering')
    await act(async () => concluirAnimacoes.splice(0).forEach((concluir) => concluir()))
    expect(painel).toHaveAttribute('data-phase', 'idle')
  })

  it('anima a saída antes de trocar o conteúdo e ignora cliques repetidos durante a transição', async () => {
    render(<Exemplo />)
    const proximo = screen.getByRole('button', { name: 'Próximo grupo' })
    fireEvent.click(proximo)
    fireEvent.click(proximo)
    expect(screen.getByText('Grupo 1')).toBeInTheDocument()
    expect(screen.queryByText('Grupo 2')).not.toBeInTheDocument()
    expect(concluirAnimacoes).toHaveLength(3)
    await act(async () => {
      concluirAnimacoes.splice(0).forEach((concluir) => concluir())
    })
    expect(screen.getByText('Grupo 2')).toBeInTheDocument()
    expect(concluirAnimacoes).toHaveLength(3)
    fireEvent.click(proximo)
    expect(screen.queryByText('Grupo 3')).not.toBeInTheDocument()
    await act(async () => {
      concluirAnimacoes.splice(0).forEach((concluir) => concluir())
    })
    fireEvent.click(proximo)
    await act(async () => {
      concluirAnimacoes.splice(0).forEach((concluir) => concluir())
    })
    expect(screen.getByText('Grupo 3')).toBeInTheDocument()
  })

  it('cancela a navegação pendente quando o painel é desmontado', async () => {
    const aoNavegar = vi.fn()
    const tela = render(<Exemplo aoNavegar={aoNavegar} />)
    fireEvent.click(screen.getByRole('button', { name: 'Próximo grupo' }))
    tela.unmount()
    await act(async () => {
      concluirAnimacoes.splice(0).forEach((concluir) => concluir())
    })
    expect(screen.queryByText('Grupo 2')).not.toBeInTheDocument()
    expect(aoNavegar).not.toHaveBeenCalled()
  })
})
