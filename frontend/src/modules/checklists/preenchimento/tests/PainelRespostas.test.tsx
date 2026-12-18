import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { PainelRespostas } from '../presentation/components/PainelRespostas'

vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('motion/react')>()),
  useReducedMotion: () => true,
}))

function Exemplo({ clicar = vi.fn() }) {
  const [pergunta, definirPergunta] = useState({ indice: 0, direcao: 1 as -1 | 1 })
  return (
    <PainelRespostas
      id={String(pergunta.indice)}
      direcao={pergunta.direcao}
      podeVoltar={pergunta.indice > 0}
      podeAvancar={pergunta.indice < 2}
      navegar={(direcao) =>
        definirPergunta(({ indice }) => ({ indice: indice + direcao, direcao }))
      }
    >
      <div role="group" aria-label="Resposta atual">
        Pergunta {pergunta.indice + 1}
      </div>
      <textarea aria-label="Observação" />
      <button onClick={clicar}>Responder</button>
    </PainelRespostas>
  )
}

function ponteiro(alvo: HTMLElement, tipo: string, x: number, y = 100, id = 1, button = 0) {
  const evento = new MouseEvent(tipo, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button,
  })
  Object.defineProperties(evento, {
    pointerId: { value: id },
    pointerType: { value: 'mouse' },
    isPrimary: { value: true },
  })
  fireEvent(alvo, evento)
  return evento
}

describe('PainelRespostas', () => {
  it('orienta o gesto, indica quando soltar e restaura a dica ao cancelar', () => {
    render(<Exemplo />)
    const painel = screen.getByRole('group', { name: 'Resposta atual' })
    expect(screen.getByText('Arraste para a próxima pergunta')).toBeInTheDocument()
    ponteiro(painel, 'pointerdown', 240)
    ponteiro(painel, 'pointermove', 210)
    expect(screen.getByText('Continue arrastando para avançar')).toBeInTheDocument()
    ponteiro(painel, 'pointermove', 150)
    expect(screen.getByText('Solte para avançar')).toBeInTheDocument()
    ponteiro(painel, 'pointercancel', 150)
    expect(screen.getByText('Arraste para a próxima pergunta')).toBeInTheDocument()
  })

  it('explica o limite sem oferecer uma troca inexistente', () => {
    render(<Exemplo />)
    const painel = screen.getByRole('group', { name: 'Resposta atual' })
    ponteiro(painel, 'pointerdown', 100)
    ponteiro(painel, 'pointermove', 220)
    expect(screen.getByText('Você está na primeira pergunta')).toBeInTheDocument()
    ponteiro(painel, 'pointerup', 220)
    expect(screen.getByText('Pergunta 1')).toBeInTheDocument()
  })
  it('mantém o gesto quando o toque transfere a captura do filho para o painel', () => {
    render(<Exemplo />)
    const painel = screen.getByRole('group', { name: 'Resposta atual' })
    ponteiro(painel, 'pointerdown', 240)
    ponteiro(painel, 'pointermove', 210)
    ponteiro(painel, 'lostpointercapture', 210)
    ponteiro(painel, 'pointermove', 100)
    ponteiro(painel, 'pointerup', 100)
    expect(screen.getByText('Pergunta 2')).toBeInTheDocument()
  })
  it('captura o arrasto horizontal e só navega ao soltar, também em movimento reduzido', () => {
    render(<Exemplo />)
    const painel = screen.getByRole('group', { name: 'Resposta atual' })
    ponteiro(painel, 'pointerdown', 240)
    const movimento = ponteiro(painel, 'pointermove', 100)
    expect(movimento.defaultPrevented).toBe(true)
    expect(screen.getByText('Pergunta 1')).toBeInTheDocument()
    ponteiro(painel, 'pointerup', 100)
    expect(screen.getByText('Pergunta 2')).toBeInTheDocument()
    ponteiro(painel, 'pointerdown', 100)
    ponteiro(painel, 'pointermove', 240)
    ponteiro(painel, 'pointerup', 240)
    expect(screen.getByText('Pergunta 1')).toBeInTheDocument()
  })

  it('mantém a pergunta em gesto curto, vertical, cancelado ou além do limite', () => {
    render(<Exemplo />)
    const painel = screen.getByRole('group', { name: 'Resposta atual' })
    for (const [fimX, fimY, fim] of [
      [220, 100, 'pointerup'],
      [220, 240, 'pointerup'],
      [100, 100, 'pointercancel'],
      [350, 100, 'pointerup'],
    ] as const) {
      ponteiro(painel, 'pointerdown', 240)
      ponteiro(painel, 'pointermove', fimX, fimY)
      ponteiro(painel, fim, fimX, fimY)
      expect(screen.getByText('Pergunta 1')).toBeInTheDocument()
    }
  })

  it('não navega ao editar campos, arrastar botões ou usar o botão direito do mouse', () => {
    render(<Exemplo />)
    for (const alvo of [screen.getByRole('textbox'), screen.getByRole('button')]) {
      ponteiro(alvo, 'pointerdown', 240)
      ponteiro(alvo, 'pointermove', 100)
      ponteiro(alvo, 'pointerup', 100)
    }
    const painel = screen.getByRole('group', { name: 'Resposta atual' })
    ponteiro(painel, 'pointerdown', 240, 100, 1, 2)
    ponteiro(painel, 'pointermove', 100)
    ponteiro(painel, 'pointerup', 100)
    expect(screen.getByText('Pergunta 1')).toBeInTheDocument()
  })

  it('ignora o clique gerado pelo arrasto e permite o próximo clique normal', () => {
    const clicar = vi.fn()
    render(<Exemplo clicar={clicar} />)
    const painel = screen.getByRole('group', { name: 'Resposta atual' })
    ponteiro(painel, 'pointerdown', 240)
    ponteiro(painel, 'pointermove', 220)
    ponteiro(painel, 'pointerup', 220)
    fireEvent.click(screen.getByRole('button'), { detail: 1 })
    expect(clicar).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button'), { detail: 1 })
    expect(clicar).toHaveBeenCalledOnce()
  })
  it('aceita um toque novo no botão mesmo se o navegador não gerar clique ao terminar o arrasto', () => {
    const clicar = vi.fn()
    render(<Exemplo clicar={clicar} />)
    const painel = screen.getByRole('group', { name: 'Resposta atual' })
    ponteiro(painel, 'pointerdown', 240)
    ponteiro(painel, 'pointermove', 220)
    ponteiro(painel, 'pointerup', 220)
    const botao = screen.getByRole('button')
    ponteiro(botao, 'pointerdown', 200)
    ponteiro(botao, 'pointerup', 200)
    fireEvent.click(botao, { detail: 1 })
    expect(clicar).toHaveBeenCalledOnce()
  })
})
