import { chaveContextual } from '../../../../lib/contexto-local'
import type { RepositorioInspecaoCampo } from '../domain/contratos'
import type { EstadoInspecaoCampo } from '../domain/dados'

export const chaveInspecaoCampo = 'flapa-inspecao-campo-demo-v1'

type AcervoCampo = {
  atual: Partial<EstadoInspecaoCampo>
  confirmadas: EstadoInspecaoCampo[]
}

function lerAcervo(): AcervoCampo | null {
  const salvo = localStorage.getItem(chaveContextual(chaveInspecaoCampo))
  if (!salvo) return null
  const dados: unknown = JSON.parse(salvo)
  if (!dados || typeof dados !== 'object' || Array.isArray(dados))
    throw new Error('Registro local inválido.')
  // A mesma chave aceita o preenchimento legado e o acervo com histórico.
  if ('atual' in dados) {
    if (
      !dados.atual ||
      typeof dados.atual !== 'object' ||
      !('confirmadas' in dados) ||
      !Array.isArray(dados.confirmadas)
    ) {
      throw new Error('Histórico local inválido.')
    }
    return dados as AcervoCampo
  }
  return { atual: dados as Partial<EstadoInspecaoCampo>, confirmadas: [] }
}

function gravar(acervo: AcervoCampo) {
  // Uma única escrita preserva conclusão anterior e nova seleção, ou não altera nenhuma.
  localStorage.setItem(chaveContextual(chaveInspecaoCampo), JSON.stringify(acervo))
}

export const repositorioInspecaoCampoLocal: RepositorioInspecaoCampo = {
  existe: () => localStorage.getItem(chaveContextual(chaveInspecaoCampo)) !== null,
  ler() {
    return lerAcervo()?.atual ?? null
  },
  listar() {
    const acervo = lerAcervo()
    return acervo ? [...acervo.confirmadas, acervo.atual] : []
  },
  salvar(estado) {
    const acervo = lerAcervo()
    if (acervo && (acervo.atual.id ?? 'campo-local') !== (estado.id ?? 'campo-local')) {
      throw new Error('A inspeção atual mudou. Reabra a tela antes de continuar.')
    }
    gravar({ atual: estado, confirmadas: acervo?.confirmadas ?? [] })
  },
  arquivarEIniciar(anterior, nova) {
    const acervo = lerAcervo()
    if (
      !acervo ||
      (acervo.atual.id ?? 'campo-local') !== anterior.id ||
      acervo.atual.etapa !== 'conclusao' ||
      !acervo.atual.confirmadoEm
    ) {
      throw new Error('A inspeção atual mudou. Reabra a tela antes de continuar.')
    }
    gravar({
      atual: nova,
      confirmadas: [...acervo.confirmadas.filter((item) => item.id !== anterior.id), anterior],
    })
  },
}
