import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { encontrarCiclos, verificarArquivo } from './architecture-policy.mjs'

const root = path.resolve('src')
const verificar = (file, source) => verificarArquivo(path.join(root, file), source, root)

describe('Fronteiras arquiteturais fiscalizadas', () => {
  it('rejeita adaptadores escondidos atrás de uma entrada pública de domínio', () => {
    expect(
      verificar(
        'modules/inspecoes/api/domain.ts',
        "export { repo } from '../registros/infrastructure/repo'",
      ).erros.length,
    ).toBeGreaterThan(0)
  })
  it('rejeita React e armazenamento no domínio', () => {
    expect(
      verificar(
        'modules/inspecoes/registros/domain/regra.ts',
        "import React from 'react'; localStorage.setItem('x','y')",
      ).erros,
    ).toHaveLength(2)
  })
  it('rejeita adaptador concreto na aplicação', () => {
    expect(
      verificar(
        'modules/inspecoes/registros/application/salvar.ts',
        "import { repo } from '../infrastructure/repo'",
      ).erros.length,
    ).toBeGreaterThan(0)
  })
  it('permite contrato público de domínio entre capacidades', () => {
    expect(
      verificar(
        'modules/indicadores/radar/domain/regra.ts',
        "import type { Inspecao } from '../../../inspecoes/api/domain'",
      ).erros,
    ).toEqual([])
  })
  it('rejeita import privado entre capacidades, inclusive dinâmico', () => {
    expect(
      verificar(
        'modules/indicadores/radar/presentation/pagina.ts',
        "const fonte = import('../../../inspecoes/registros/infrastructure/repo')",
      ).erros.length,
    ).toBeGreaterThan(0)
  })
  it('rejeita I/O em apresentação e permite DOM de foco', () => {
    expect(
      verificar(
        'modules/inspecoes/registros/presentation/pagina.tsx',
        'document.activeElement?.focus(); fetch("/api")',
      ).erros,
    ).toHaveLength(1)
  })
  it('não cria aresta de execução para import de tipo', () => {
    expect(
      verificar(
        'modules/indicadores/radar/domain/regra.ts',
        "import type { Inspecao } from '../../../inspecoes/api/domain'",
      ).dependencias,
    ).toEqual([])
  })
  it('detecta ciclo de execução e aceita grafo acíclico', () => {
    expect(
      encontrarCiclos(
        new Map([
          ['a', ['b']],
          ['b', ['a']],
        ]),
      ),
    ).toEqual([['a', 'b', 'a']])
    expect(
      encontrarCiclos(
        new Map([
          ['a', ['b']],
          ['b', []],
        ]),
      ),
    ).toEqual([])
  })
})
