import { render, screen, within } from '@testing-library/react'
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

function Preenchimento({ editavel = true }) {
  const [respostas, definirRespostas] = useState<Record<string, RespostaChecklist>>({})
  return (
    <AreaRespostas
      itens={itens}
      respostas={respostas}
      pendencias={{}}
      editavel={editavel}
      demonstrativo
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

describe('AreaRespostas', () => {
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
