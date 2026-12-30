import { validarArquivoCampo, type AnexoCampo, type ArquivoCampo, type ArquivoSelecionadoCampo, type RepositorioArquivosCampo } from '../domain/anexos'
import type { EstadoInspecaoCampo } from '../domain/dados'
import type { RepositorioInspecaoCampo } from '../domain/contratos'

export function criarEdicaoAnexosCampo(
  arquivos: RepositorioArquivosCampo,
  inspecoes: RepositorioInspecaoCampo,
  novoId: () => string,
) {
  async function limpar(candidatos: AnexoCampo[], mantidos: AnexoCampo[]) {
    const conservar = new Set(mantidos.filter((item) => typeof item !== 'string').map((item) => item.id))
    const ids = [...new Set(candidatos.filter((item) => typeof item !== 'string').map((item) => item.id))].filter((id) => !conservar.has(id))
    if (ids.length) await arquivos.remover(ids)
  }
  return {
    async adicionar(selecionados: ArquivoSelecionadoCampo[]): Promise<ArquivoCampo[]> {
      selecionados.forEach(validarArquivoCampo)
      const novos = await Promise.all(selecionados.map(async (item) => {
        const conteudo = await item.ler()
        if (conteudo.byteLength !== item.tamanho) throw new Error(`Não foi possível ler ${item.nome} completamente.`)
        return { id: novoId(), nome: item.nome, tipo: item.tipo, tamanho: item.tamanho, conteudo }
      }))
      if (novos.length) await arquivos.guardar(novos)
      return novos.map(({ conteudo: _conteudo, ...referencia }) => referencia)
    },
    async consultar(anexo: AnexoCampo) {
      if (typeof anexo === 'string') throw new Error('Este anexo antigo foi salvo somente pelo nome. A prévia não está disponível.')
      const arquivo = await arquivos.buscar(anexo.id)
      if (!arquivo || arquivo.tamanho !== anexo.tamanho || arquivo.tipo !== anexo.tipo)
        throw new Error('O arquivo não está disponível neste dispositivo.')
      return arquivo
    },
    async salvar(estado: EstadoInspecaoCampo, descricao: string, anexos: AnexoCampo[], selecionados: AnexoCampo[]) {
      if (estado.etapa !== 'ocorrencia' || estado.confirmadoEm) throw new Error('Uma inspeção confirmada não permite alterar anexos.')
      if (!descricao.trim()) throw new Error('Descreva a ocorrência antes de salvar.')
      const anteriores = estado.ocorrencias[estado.itemOcorrencia]?.anexos ?? []
      const novoEstado: EstadoInspecaoCampo = {
        ...estado, etapa: 'checklist',
        ocorrencias: { ...estado.ocorrencias, [estado.itemOcorrencia]: { descricao: descricao.trim(), anexos } },
      }
      // Persistir os vínculos antes de apagar bytes evita perder a evidência se o acervo falhar.
      inspecoes.salvar(novoEstado)
      try {
        await limpar([...anteriores, ...selecionados], anexos)
        return { estado: novoEstado, aviso: '' }
      } catch {
        return { estado: novoEstado, aviso: 'Ocorrência salva. Não foi possível liberar os arquivos removidos do armazenamento local.' }
      }
    },
    descartar: (selecionados: AnexoCampo[], anteriores: AnexoCampo[]) => limpar(selecionados, anteriores),
  }
}
