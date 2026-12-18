import type { RepositorioExecucaoChecklist } from '../domain/execucao'
import type { DadosExecucaoChecklist } from '../domain/dados'
import type {
  ExecucaoPreparada,
  RepositorioContinuidade,
  TransporteContinuidade,
  OperacaoContinuidade,
} from '../domain/continuidade'
import type { RespostaChecklist } from '../../preenchimento/domain/dados'
import type { PedidoPreparacao } from '../domain/preparacao'
import { validarPreparacao } from '../domain/preparacao'
import { evidenciasDaResposta } from '../domain/evidencias'

export function criarContinuidadeChecklist<Arquivo>(
  http: RepositorioExecucaoChecklist<Arquivo>,
  armazenamento: RepositorioContinuidade,
  transporte: TransporteContinuidade<Arquivo>,
  escopo: () => string,
  novoId: () => string,
) {
  const exigirContexto = (contexto: string) => {
    if (contexto !== escopo())
      throw new Error('O contexto operacional foi alterado. A fila anterior foi preservada.')
  }
  const chaveOrdem = (id: string) => escopo() + ':ordem:' + id
  const chaveRevisao = (id: string) => escopo() + ':revisao:' + id
  const pendentes = (r: ExecucaoPreparada) =>
    r.operacoes.filter((o) => o.estado !== 'ACKNOWLEDGED' && o.estado !== 'ARCHIVED')
  function apresentar(r: ExecucaoPreparada): DadosExecucaoChecklist {
    return {
      ...r.dados,
      continuidade: {
        local: r.modo === 'LOCAL',
        pendentes: pendentes(r).length,
        versaoCentral: r.versaoCentral,
        conflito: r.operacoes.some((o) => o.estado === 'CONFLICT' || o.estado === 'REJECTED'),
        fila: r.operacoes.map(({ id, tipo, estado }) => ({ id, tipo, estado })),
      },
    }
  }
  async function preparar(ordem: string) {
    const contexto = escopo(),
      chave = chaveOrdem(ordem)
    const existente = await armazenamento.porOrdem(chave)
    exigirContexto(contexto)
    if (existente?.modo === 'LOCAL') return apresentar(existente)
    const dados = await http.carregar(ordem)
    if (!dados.revisao.podeEditar || dados.revisao.historica)
      throw new Error('Prepare uma revisão corrente em rascunho.')
    exigirContexto(contexto)
    const arquivos: ExecucaoPreparada['arquivos'] = []
    const ids = new Set<string>()
    for (const resposta of Object.values(dados.respostas))
      for (const evidencia of evidenciasDaResposta(resposta)) {
        if (ids.has(evidencia.id)) continue
        arquivos.push(await transporte.baixarArquivo(evidencia.id, evidencia.nome))
        ids.add(evidencia.id)
        exigirContexto(contexto)
      }
    const dispositivoId =
      existente?.dispositivoId ?? (await armazenamento.dispositivo(contexto, novoId))
    exigirContexto(contexto)
    await transporte.registrarDispositivo(dispositivoId)
    exigirContexto(contexto)
    return apresentar(
      await armazenamento.atualizar(chave, (atual) => {
        exigirContexto(contexto)
        if (atual && pendentes(atual).length)
          throw new Error(
            'Há alterações locais pendentes. Exporte ou sincronize antes de preparar novamente.',
          )
        return {
          chave,
          escopo: contexto,
          indiceRevisao: contexto + ':revisao:' + dados.revisao.id,
          dispositivoId,
          modo: 'LOCAL',
          versaoCentral: dados.revisao.versaoLock,
          dados,
          operacoes: atual?.operacoes ?? [],
          arquivos: [...(atual?.arquivos ?? []).filter((a) => !ids.has(a.id)), ...arquivos],
        }
      }),
    )
  }
  async function carregar(ordem: string, revisaoSelecionada?: string) {
    const contexto = escopo()
    if (!revisaoSelecionada) {
      const r = await armazenamento.porOrdem(chaveOrdem(ordem))
      exigirContexto(contexto)
      if (r?.modo === 'LOCAL') return apresentar(r)
    }
    return http.carregar(ordem, revisaoSelecionada)
  }
  function editavel(
    r: ExecucaoPreparada | undefined,
    versao: number,
    contexto: string,
  ): asserts r is ExecucaoPreparada {
    exigirContexto(contexto)
    if (!r || r.modo !== 'LOCAL' || r.dados.revisao.versaoLock !== versao)
      throw Object.assign(new Error('A edição local mudou. Preserve o conteúdo e reconcilie.'), {
        status: 409,
      })
    if (r.operacoes.some((o) => o.estado === 'CONFLICT' || o.estado === 'REJECTED'))
      throw Object.assign(new Error('Resolva explicitamente o conflito da fila antes de editar.'), {
        status: 409,
      })
  }
  function respostasOperacao(
    revisaoId: string,
    versaoBase: number,
    respostas: Record<string, RespostaChecklist>,
  ): OperacaoContinuidade {
    return { id: novoId(), tipo: 'RESPOSTAS', revisaoId, versaoBase, respostas, estado: 'PENDING' }
  }
  async function salvar(
    revisao: string,
    versao: number,
    respostas: Record<string, RespostaChecklist>,
  ) {
    const contexto = escopo(),
      r = await armazenamento.porRevisao(chaveRevisao(revisao))
    exigirContexto(contexto)
    if (!r || r.modo !== 'LOCAL') return http.salvar(revisao, versao, respostas)
    const salvo = await armazenamento.atualizar(r.chave, (atual) => {
      editavel(atual, versao, contexto)
      if (!Object.values(respostas).some((resposta) => resposta.condicao)) return atual
      return {
        ...atual,
        dados: {
          ...atual.dados,
          respostas,
          revisao: { ...atual.dados.revisao, versaoLock: versao + 1 },
        },
        operacoes: [...atual.operacoes, respostasOperacao(revisao, versao, respostas)],
      }
    })
    return {
      versaoLock: salvo.dados.revisao.versaoLock,
      continuidade: apresentar(salvo).continuidade,
    }
  }
  async function registrarPreparacao(pedido: PedidoPreparacao) {
    const contexto = escopo(),
      r = await armazenamento.porRevisao(chaveRevisao(pedido.revisaoId))
    exigirContexto(contexto)
    if (!r || r.modo !== 'LOCAL') return transporte.registrar(pedido)
    validarPreparacao(pedido.conteudo)
    const salvo = await armazenamento.atualizar(r.chave, (atual) => {
      exigirContexto(contexto)
      const anterior = atual?.operacoes.find((o) => o.id === pedido.id)
      if (anterior) {
        if (
          anterior.tipo !== 'PREPARACAO' ||
          JSON.stringify(anterior.pedido) !== JSON.stringify(pedido)
        )
          throw Object.assign(new Error('Identidade local já utilizada por outro comando.'), {
            status: 409,
          })
        return atual!
      }
      editavel(atual, pedido.versaoBase, contexto)
      return {
        ...atual,
        dados: {
          ...atual.dados,
          preparacao: pedido.conteudo,
          revisao: { ...atual.dados.revisao, versaoLock: pedido.versaoBase + 1 },
        },
        operacoes: [
          ...atual.operacoes,
          {
            id: pedido.id,
            tipo: 'PREPARACAO',
            pedido,
            revisaoId: pedido.revisaoId,
            versaoBase: pedido.versaoBase,
            estado: 'PENDING',
          },
        ],
      }
    })
    return { versao: pedido.versaoBase + 1, continuidade: apresentar(salvo).continuidade }
  }
  async function enviarEvidencia(
    revisao: string,
    item: string,
    arquivo: Arquivo,
    versao: number,
    respostas: Record<string, RespostaChecklist>,
  ) {
    const contexto = escopo(),
      r = await armazenamento.porRevisao(chaveRevisao(revisao))
    exigirContexto(contexto)
    if (!r || r.modo !== 'LOCAL')
      return http.enviarEvidencia(revisao, item, arquivo, versao, respostas)
    if (!respostas[item]?.condicao) throw new Error('Responda o item antes de anexar uma foto.')
    const foto = await transporte.lerArquivo(novoId(), arquivo)
    exigirContexto(contexto)
    if (
      !['image/png', 'image/jpeg'].includes(foto.tipo) ||
      !foto.conteudo.byteLength ||
      foto.conteudo.byteLength > 10 * 1024 * 1024
    )
      throw new Error('Selecione PNG/JPEG de até 10 MB.')
    const salvo = await armazenamento.atualizar(r.chave, (atual) => {
      editavel(atual, versao, contexto)
      const operacoes = [...atual.operacoes]
      let base = versao
      if (JSON.stringify(atual.dados.respostas) !== JSON.stringify(respostas))
        operacoes.push(respostasOperacao(revisao, base++, respostas))
      operacoes.push({
        id: foto.id,
        tipo: 'FOTO',
        arquivoId: foto.id,
        itemId: item,
        revisaoId: revisao,
        versaoBase: base,
        estado: 'PENDING',
      })
      const resposta = respostas[item]
      const novas = {
        ...respostas,
        [item]: {
          ...resposta,
          evidencias: [...evidenciasDaResposta(resposta), { id: foto.id, nome: foto.nome }],
        },
      }
      return {
        ...atual,
        arquivos: [...atual.arquivos, foto],
        operacoes,
        dados: {
          ...atual.dados,
          respostas: novas,
          revisao: { ...atual.dados.revisao, versaoLock: base + 1 },
        },
      }
    })
    return {
      id: foto.id,
      nome: foto.nome,
      versaoLock: salvo.dados.revisao.versaoLock,
      continuidade: apresentar(salvo).continuidade,
    }
  }
  async function sincronizar(ordem: string) {
    const contexto = escopo(),
      chave = chaveOrdem(ordem)
    let r = await armazenamento.porOrdem(chave)
    if (!r) throw new Error('Prepare esta execução antes de sincronizar.')
    for (;;) {
      exigirContexto(contexto)
      const op = pendentes(r)[0]
      if (!op) break
      if (op.estado === 'CONFLICT' || op.estado === 'REJECTED')
        throw new Error('A fila exige resolução explícita. O conteúdo local foi preservado.')
      r = await armazenamento.atualizar(chave, (atual) => {
        exigirContexto(contexto)
        if (!atual) throw new Error('Preparação ausente.')
        return {
          ...atual,
          operacoes: atual.operacoes.map((o) => (o.id === op.id ? { ...o, estado: 'SENDING' } : o)),
        }
      })
      const indice = r.operacoes.findIndex((o) => o.id === op.id)
      const dependencia = r.operacoes
        .slice(0, indice)
        .filter(
          (o) =>
            o.tipo === 'RESPOSTAS' && o.revisaoId === op.revisaoId && o.estado === 'ACKNOWLEDGED',
        )
        .at(-1)?.id
      const arquivo = op.tipo === 'FOTO' ? r.arquivos.find((a) => a.id === op.arquivoId) : undefined
      exigirContexto(contexto)
      const recibo = await transporte.aplicar(r.dispositivoId, op, dependencia, arquivo)
      r = await armazenamento.atualizar(chave, (atual) => {
        exigirContexto(contexto)
        if (!atual) throw new Error('Preparação ausente.')
        const aplicado = recibo.estado === 'APPLIED' && recibo.versao === op.versaoBase + 1
        return {
          ...atual,
          versaoCentral: aplicado ? recibo.versao! : atual.versaoCentral,
          operacoes: atual.operacoes.map((o) =>
            o.id === op.id && o.estado !== 'ARCHIVED'
              ? {
                  ...o,
                  estado: aplicado
                    ? 'ACKNOWLEDGED'
                    : recibo.estado === 'REJECTED'
                      ? 'REJECTED'
                      : 'CONFLICT',
                  recibo: recibo.recibo,
                }
              : o,
          ),
        }
      })
    }
    exigirContexto(contexto)
    const dados = await http.carregar(ordem)
    exigirContexto(contexto)
    return apresentar(
      await armazenamento.atualizar(chave, (atual) => {
        exigirContexto(contexto)
        if (!atual || pendentes(atual).length)
          throw new Error('A fila mudou durante a consulta. Conteúdo preservado.')
        return { ...atual, modo: 'CENTRAL', dados, versaoCentral: dados.revisao.versaoLock }
      }),
    )
  }
  async function exportar(ordem: string) {
    const contexto = escopo(),
      registro = await armazenamento.porOrdem(chaveOrdem(ordem))
    exigirContexto(contexto)
    if (!registro) throw new Error('Execução local não encontrada.')
    return registro
  }
  async function descartar(ordem: string, confirmado: boolean) {
    if (!confirmado) throw new Error('Confirme explicitamente o descarte da fila local.')
    const contexto = escopo(),
      chave = chaveOrdem(ordem)
    const antes = await armazenamento.porOrdem(chave)
    exigirContexto(contexto)
    if (!antes) throw new Error('Execução local não encontrada.')
    const dados = await http.carregar(ordem)
    exigirContexto(contexto)
    return apresentar(
      await armazenamento.atualizar(chave, (atual) => {
        exigirContexto(contexto)
        if (!atual) throw new Error('Execução local não encontrada.')
        if (
          atual.dados.revisao.versaoLock !== antes.dados.revisao.versaoLock ||
          atual.modo !== antes.modo
        )
          throw new Error(
            'A execução mudou durante a consulta. Revise e exporte o conteúdo antes de confirmar o descarte novamente.',
          )
        return {
          ...atual,
          modo: 'CENTRAL',
          dados,
          versaoCentral: dados.revisao.versaoLock,
          operacoes: atual.operacoes.map((o) =>
            o.estado === 'ACKNOWLEDGED' || o.estado === 'ARCHIVED'
              ? o
              : { ...o, estado: 'ARCHIVED' },
          ),
        }
      }),
    )
  }
  async function arquivoLocal(id: string) {
    const contexto = escopo(),
      r = await armazenamento.porEvidencia(contexto + ':arquivo:' + id)
    exigirContexto(contexto)
    return r?.modo === 'LOCAL' ? r.arquivos.find((a) => a.id === id) : undefined
  }
  const operacional: RepositorioExecucaoChecklist<Arquivo> = {
    carregar,
    salvar,
    enviarEvidencia,
    async removerEvidencia(revisao, evidencia, versao, motivo) {
      const contexto = escopo(),
        r = await armazenamento.porRevisao(chaveRevisao(revisao))
      exigirContexto(contexto)
      if (r?.modo === 'LOCAL')
        throw new Error(
          'Sincronize antes de retirar evidências centrais. A foto local permanece exportável.',
        )
      return http.removerEvidencia(revisao, evidencia, versao, motivo)
    },
  }
  return {
    operacional,
    preparar: (ordem: string) => armazenamento.exclusivo(chaveOrdem(ordem), () => preparar(ordem)),
    sincronizar: (ordem: string) =>
      armazenamento.exclusivo(chaveOrdem(ordem), () => sincronizar(ordem)),
    registrarPreparacao,
    exportar,
    descartar: (ordem: string, confirmado: boolean) =>
      armazenamento.exclusivo(chaveOrdem(ordem), () => descartar(ordem, confirmado)),
    arquivoLocal,
  }
}
