import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConfirmacaoAgenda } from '../presentation/components/ConfirmacaoAgenda'
import { useOrdensManutencao } from '../presentation/hooks/useOrdensManutencao'

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'demo')
  localStorage.clear()
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  localStorage.clear()
})

describe('confirmação da agenda', () => {
  it('oferece desfazer e mantém a confirmação até terminar a saída', async () => {
    const usuario = userEvent.setup()
    const desfazer = vi.fn(() => true)
    const fechar = vi.fn()
    const { container } = render(
      <ConfirmacaoAgenda
        aviso={{ id: 1, titulo: 'Ordem removida', detalhe: 'Salvo neste navegador.', desfazer }}
        aoDesfazer={desfazer}
        aoFechar={fechar}
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Ordem removida')
    expect(container.querySelector('.t-success-check')).toHaveAttribute('data-state', 'in')
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(desfazer).toHaveBeenCalledOnce()
    await usuario.click(screen.getByRole('button', { name: 'Fechar confirmação' }))
    expect(container.querySelector('.equipe-feedback')).toBeInTheDocument()
    fireEvent.transitionEnd(container.querySelector('.equipe-feedback')!, {
      propertyName: 'opacity',
    })
    expect(fechar).toHaveBeenCalled()
  })

  it('mantém o erro de desfazer visível e permite tentar novamente', async () => {
    const desfazer = vi.fn(() => false)
    render(
      <ConfirmacaoAgenda
        aviso={{
          id: 1,
          titulo: 'Ordem removida',
          detalhe: 'Salvo neste navegador.',
          desfazer: () => {},
        }}
        erro="O horário anterior agora está ocupado."
        aoDesfazer={desfazer}
        aoFechar={() => {}}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(screen.getByRole('alert')).toHaveTextContent('horário anterior agora está ocupado')
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeEnabled()
  })

  it('publica sucesso somente após persistir e mostra a reversão real no hook', () => {
    const { result } = renderHook(useOrdensManutencao)
    act(() => {
      result.current.agendar({
        mantenedorId: 'ana',
        equipamento: 'EQ-TESTE',
        atividade: 'Revisão',
        inicio: '2099-12-03T14:00',
        fim: '2099-12-03T15:00',
      })
    })
    expect(result.current.feedback.aviso?.titulo).toBe('Ordem agendada')
    expect(result.current.ordens.some((item) => item.equipamento === 'EQ-TESTE')).toBe(true)
    act(() => {
      result.current.feedback.desfazer()
    })
    expect(result.current.ordens.some((item) => item.equipamento === 'EQ-TESTE')).toBe(false)
    expect(result.current.feedback.aviso?.titulo).toBe('Alteração desfeita')
    expect(result.current.feedback.aviso?.desfazer).toBeUndefined()
  })

  it('não anuncia sucesso nem oferece desfazer quando a gravação falha', () => {
    const { result } = renderHook(useOrdensManutencao)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('Sem espaço para salvar')
    })
    act(() => {
      result.current.agendar({
        mantenedorId: 'ana',
        equipamento: 'EQ-TESTE',
        atividade: 'Revisão',
        inicio: '2099-12-03T14:00',
        fim: '2099-12-03T15:00',
      })
    })
    expect(result.current.erro).toBe('Sem espaço para salvar')
    expect(result.current.feedback.aviso).toBeNull()
  })
})
