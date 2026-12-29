import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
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
      anexar={(id, evento) =>
        definirRespostas((atuais) => ({
          ...atuais,
          [id]: { ...atuais[id], evidenciaNome: evento.target.files?.[0]?.name },
        }))
      }
    />
  )
}

describe('AreaRespostas', () => {
  it('limpa seleção, texto e arquivo pendente sem alterar outro item e permite anexar novamente', async () => {
    const user = userEvent.setup()
    render(<Preenchimento />)
    const pneus = screen.getByRole('heading', { name: 'Pneus' }).closest('article')!
    const rodas = screen.getByRole('heading', { name: 'Rodas' }).closest('article')!
    await user.click(within(rodas).getByLabelText('Conforme'))
    await user.click(within(pneus).getByLabelText('Conforme'))
    await user.click(within(pneus).getByRole('button', { name: 'Adicionar observação' }))
    await user.type(within(pneus).getByRole('textbox'), 'Texto a descartar')
    const arquivo = new File(['imagem'], 'foto.jpg', { type: 'image/jpeg' })
    await user.upload(within(pneus).getByLabelText('Anexar evidência (opcional)'), arquivo)
    await user.click(within(pneus).getByRole('button', { name: 'Limpar resposta' }))
    expect(within(pneus).getByLabelText('Conforme')).not.toBeChecked()
    expect(within(rodas).getByLabelText('Conforme')).toBeChecked()
    await user.click(within(pneus).getByLabelText('Conforme'))
    await user.click(within(pneus).getByRole('button', { name: 'Adicionar observação' }))
    expect(within(pneus).getByRole('textbox')).toHaveValue('')
    const upload = within(pneus).getByLabelText<HTMLInputElement>('Anexar evidência (opcional)')
    expect(upload.files).toHaveLength(0)
    expect(within(pneus).queryByText('Arquivo selecionado: foto.jpg')).not.toBeInTheDocument()
    await user.upload(upload, arquivo)
    expect(within(pneus).getByText('Arquivo selecionado: foto.jpg')).toBeInTheDocument()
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

it('limpar no modo integrado preserva observação, identidade e evidências já recebidas', async () => {
  const alteracoes: Partial<RespostaChecklist>[] = []
  render(
    <AreaRespostas
      itens={[itens[0]]}
      respostas={{
        Pneus: {
          id: 'resposta-central',
          condicao: 'NAO_CONFORME',
          observacao: 'Conteúdo preservado',
          evidenciaNome: 'foto.jpg',
          evidenciaIds: ['foto-central'],
          evidencias: [{ id: 'foto-central', nome: 'foto.jpg' }],
        },
      }}
      pendencias={{}}
      editavel
      demonstrativo={false}
      atualizar={(_id, alteracao) => alteracoes.push(alteracao)}
      anexar={() => {}}
    />,
  )
  await userEvent.setup().click(screen.getByRole('button', { name: 'Limpar resposta' }))
  expect(alteracoes).toEqual([{ condicao: undefined }])
})
