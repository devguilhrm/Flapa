import { describe, expect, it } from 'vitest'
import { navegacaoDoPerfil } from '../../../../app/navigation'

describe('acesso ao radar de métricas', () => {
  it('exibe o item apenas para o administrador', () => {
    expect(
      navegacaoDoPerfil('administrador').some((item) => item.caminho === '/radar-metricas'),
    ).toBe(true)
    expect(navegacaoDoPerfil('tecnico').some((item) => item.caminho === '/radar-metricas')).toBe(
      false,
    )
  })
})
