import type { RepositorioInspecaoCampo } from '../domain/contratos'
import type { EstadoInspecaoCampo, GrupoCampo } from '../domain/dados'
import { pendenciasCampo } from '../domain/regras'

export function criarEstadoInspecaoCampo(
  repositorio: RepositorioInspecaoCampo,
  estadoInicialCampo: () => EstadoInspecaoCampo,
  grupos: GrupoCampo[],
  novoId: () => string,
  autorAtual: () => EstadoInspecaoCampo['autor'] = () => undefined,
) {
  function completar(dados: Partial<EstadoInspecaoCampo> = {}): EstadoInspecaoCampo {
    return { ...estadoInicialCampo(), id: 'campo-local', codigo: 'INS-0042', ...dados }
  }
  function carregar(): EstadoInspecaoCampo {
    try {
      const dados = repositorio.ler()
      if (dados?.etapa && dados.respostas && dados.ocorrencias) return completar(dados)
    } catch {
      /* Um registro local inválido usa o estado inicial; a gravação não substitui dados inválidos. */
    }
    return { ...completar(), autor: autorAtual() }
  }
  return {
    pendencias: (estado: EstadoInspecaoCampo) => pendenciasCampo(estado, grupos),
    carregar,
    listar: () => repositorio.listar().map(completar),
    nova(): EstadoInspecaoCampo {
      const anterior = carregar()
      if (anterior.etapa !== 'conclusao' || !anterior.confirmadoEm) {
        throw new Error('Conclua a inspeção atual antes de iniciar outra.')
      }
      const id = novoId()
      const nova: EstadoInspecaoCampo = {
        ...estadoInicialCampo(),
        id,
        autor: autorAtual(),
        codigo: `INS-${id.split('-')[0].toUpperCase()}`,
        etapa: 'selecao',
        respostas: {},
        ocorrencias: {},
        horimetro: '',
      }
      repositorio.arquivarEIniciar(anterior, nova)
      return nova
    },
    salvar: (estado: EstadoInspecaoCampo) => repositorio.salvar(estado),
  }
}
