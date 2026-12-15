import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { ItemChecklist, RespostaChecklist } from '../domain/dados'
import { AreaRespostas } from '../presentation/components/AreaRespostas'

const itens: ItemChecklist[] = ['Pneus', 'Rodas'].map((descricao) => ({
  id: descricao,
  grupo_id: 'grupo',
  codigo: descricao,
  descricao,
  instrucao: 'Confira o componente.',
  obrigatorio: true,
  permiteNa: true,
  exigeObservacaoNc: true,
  exigeEvidenciaNc: true,
}))

function Preenchimento({ editavel = true, ultimo = false, mudarGrupo = vi.fn() }) {
  const [respostas, definirRespostas] = useState<Record<string, RespostaChecklist>>({})
  return (
    <AreaRespostas
      itens={itens}
      respostas={respostas}
      pendencias={{}}
      editavel={editavel}
      demonstrativo
      iniciarNoUltimoItem={ultimo}
      mudarGrupo={mudarGrupo}
      atualizar={(id, alteracao) =>
        definirRespostas((atuais) => ({
          ...atuais,
            [id]: { ...(atuais[id] ?? { observacao: '' }), ...alteracao },
        }))
      }
      anexar={vi.fn()}
    />
  )
}

function deslizar(alvo: HTMLElement, x: number, y = 0) {
  fireEvent.touchStart(alvo, { touches: [{ clientX: 200, clientY: 100 }] })
  fireEvent.touchEnd(alvo, {
    touches: [],
    changedTouches: [{ clientX: 200 + x, clientY: 100 + y }],
  })
}

describe('AreaRespostas', () => {
  it('navega entre perguntas antes de atravessar grupos e conserva a seleção', async () => {
    const user = userEvent.setup()
    const mudarGrupo = vi.fn()
    render(<Preenchimento mudarGrupo={mudarGrupo} />)
    const area = screen.getByRole('region', { name: 'Perguntas do grupo' })
    const primeira = screen.getByRole('group', { name: 'Resposta para Pneus' })
    await user.click(within(primeira).getByLabelText('Conforme'))
    deslizar(area, -120)
    expect(screen.getByText(/Pergunta 2 de 2/)).toBeInTheDocument()
    expect(mudarGrupo).not.toHaveBeenCalled()
    deslizar(area, -120)
    expect(mudarGrupo).toHaveBeenLastCalledWith(1)
    deslizar(area, 120)
    expect(screen.getByText(/Pergunta 1 de 2/)).toBeInTheDocument()
    expect(within(primeira).getByLabelText('Conforme')).toBeChecked()
    deslizar(area, 120)
    expect(mudarGrupo).toHaveBeenLastCalledWith(-1)
  })

  it('ignora gestos curtos, verticais, cancelados e iniciados em controles', async () => {
    const user = userEvent.setup()
    render(<Preenchimento />)
    const area = screen.getByRole('region', { name: 'Perguntas do grupo' })
    deslizar(area, -20)
    deslizar(area, -80, 150)
    const primeira = screen.getByRole('group', { name: 'Resposta para Pneus' })
    await user.click(within(primeira).getByLabelText('Não conforme'))
    deslizar(screen.getByRole('textbox'), -120)
    fireEvent.touchStart(area, { touches: [{ clientX: 200, clientY: 100 }] })
    fireEvent.touchCancel(area)
    fireEvent.touchEnd(area, { touches: [], changedTouches: [{ clientX: 20, clientY: 100 }] })
    fireEvent.touchStart(area, {
      touches: [
        { clientX: 200, clientY: 100 },
        { clientX: 210, clientY: 100 },
      ],
    })
    fireEvent.touchEnd(area, { touches: [], changedTouches: [{ clientX: 20, clientY: 100 }] })
    expect(screen.getByText(/Pergunta 1 de 2/)).toBeInTheDocument()
  })

  it('começa pela última pergunta ao voltar do grupo seguinte e permite usar botões', async () => {
    const user = userEvent.setup()
    render(<Preenchimento ultimo />)
    expect(screen.getByText(/Pergunta 2 de 2/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Pergunta anterior' }))
    expect(screen.getByText(/Pergunta 1 de 2/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Próxima pergunta' }))
    expect(screen.getByText(/Pergunta 2 de 2/)).toBeInTheDocument()
  })

  it('preserva a observação ao limpar a condição e respeita consulta sem edição', async () => {
    const user = userEvent.setup()
    const tela = render(<Preenchimento />)
    const primeira = screen.getByRole('group', { name: 'Resposta para Pneus' })
    const opcao = within(primeira).getByLabelText('Não conforme')
    await user.click(opcao)
    await user.type(screen.getByRole('textbox'), 'Desgaste observado')
    await user.click(opcao)
    expect(opcao).not.toBeChecked()
    await user.click(opcao)
    expect(screen.getByRole('textbox')).toHaveValue('Desgaste observado')
    tela.rerender(<Preenchimento editavel={false} />)
    await user.click(opcao)
    expect(opcao).toBeChecked()
    expect(opcao).toBeDisabled()
  })
})
