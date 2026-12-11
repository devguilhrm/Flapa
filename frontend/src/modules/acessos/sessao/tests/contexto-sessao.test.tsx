import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SessaoProvider, useSessao } from '../presentation/hooks/useSessao'
import type { Identidade } from '../domain/sessao'

const ana: Identidade = { id: 'ana', nome: 'Ana', email: '', perfil: 'tecnico', frenteId: 'norte' }
function Tela() {
  const { usuario, sair } = useSessao()
  return (
    <>
      <span>{usuario?.nome ?? 'Sem usuário'}</span>
      <button onClick={() => void sair()}>Sair</button>
    </>
  )
}
describe('Concorrência da restauração de sessão', () => {
  it('resposta antiga de restauração não reabre sessão depois de sair', async () => {
    let responder!: (usuario: Identidade) => void
    const pendente = new Promise<Identidade>((resolve) => {
      responder = resolve
    })
    render(
      <SessaoProvider operacoes={{ consultar: () => pendente, entrar: () => ana, sair: vi.fn() }}>
        <Tela />
      </SessaoProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    await act(async () => {
      responder(ana)
      await pendente
    })
    expect(screen.getByText('Sem usuário')).toBeInTheDocument()
    expect(screen.queryByText('Ana')).not.toBeInTheDocument()
  })
})
