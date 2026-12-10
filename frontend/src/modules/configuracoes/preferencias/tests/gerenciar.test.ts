import { describe, expect, it, vi } from 'vitest'
import { criarGerenciadorPreferencias } from '../application/gerenciar'
import { preferenciasPadrao } from '../domain/dados'

describe('gerenciamento de preferências', () => {
  it('completa dados antigos com valores padrão', () => {
    const gerenciador = criarGerenciadorPreferencias({
      ler: () => ({ avisosNoSistema: false }),
      salvar: vi.fn(),
      remover: vi.fn(),
    })
    expect(gerenciador.carregar()).toEqual({ ...preferenciasPadrao, avisosNoSistema: false })
  })

  it('usa valores padrão quando a leitura local falha', () => {
    const gerenciador = criarGerenciadorPreferencias({
      ler: () => {
        throw new Error('Dados inválidos')
      },
      salvar: vi.fn(),
      remover: vi.fn(),
    })
    expect(gerenciador.carregar()).toEqual(preferenciasPadrao)
  })

  it('restaura a preferência somente depois de remover o registro local', () => {
    const remover = vi.fn(() => {
      throw new Error('Armazenamento indisponível')
    })
    const gerenciador = criarGerenciadorPreferencias({ ler: vi.fn(), salvar: vi.fn(), remover })
    expect(() => gerenciador.restaurar()).toThrow('Armazenamento indisponível')
    expect(remover).toHaveBeenCalledOnce()
  })
})
