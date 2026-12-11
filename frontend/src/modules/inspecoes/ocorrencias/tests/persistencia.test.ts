import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { historicoOperacional } from '../../../../app/composicao/historico'
import { ocorrenciasService } from '../../../../app/composicao/ocorrencias'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('Consistência da ocorrência e do histórico local', () => {
  it('não registra a resolução quando a gravação da ocorrência falha', () => {
    const itens = ocorrenciasService.listar()
    itens[0] = { ...itens[0], situacao: 'RESOLVIDA', correcaoVerificada: true }
    const gravar = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      chave,
      valor,
    ) {
      if (chave === 'flapa-ocorrencias-v1') throw new Error('Armazenamento cheio')
      gravar.call(this, chave, valor)
    })
    expect(() => ocorrenciasService.salvar(itens)).toThrow('Armazenamento cheio')
    expect(
      historicoOperacional
        .listar()
        .filter((item) => item.id === itens[0].id && item.situacao === 'RESOLVIDA'),
    ).toHaveLength(0)
  })
})
