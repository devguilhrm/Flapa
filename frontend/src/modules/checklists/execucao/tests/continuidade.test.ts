import { describe, expect, it, vi } from 'vitest'
import { criarContinuidadeChecklist } from '../application/continuar'
import type {
  ExecucaoPreparada,
  RepositorioContinuidade,
  TransporteContinuidade,
} from '../domain/continuidade'
import type { RepositorioExecucaoChecklist } from '../domain/execucao'
import type { DadosExecucaoChecklist } from '../domain/dados'
import { exportarExecucaoPreparada } from '../infrastructure/continuidade-arquivos'

const dados: DadosExecucaoChecklist = {
  inspecao: { id: 'os', codigo: 'OS', equipamento: 'FL-1', categoria: 'Trator', inspetor: 'Ana' },
  revisao: { id: 'rev', numero: 1, status: 'RASCUNHO', versaoLock: 1, podeEditar: true },
  checklist: { id: 'check', nome: 'Rotina', tipo: '', versao: 1, grupos: [] },
  respostas: {},
  pendencias: {},
}
function cenario() {
  const registros = new Map<string, ExecucaoPreparada>()
  const clonar = <T>(valor: T) => structuredClone(valor)
  const bloqueios = new Set<string>()
  const dispositivos = new Map<string, string>()
  const armazenamento: RepositorioContinuidade = {
    async dispositivo(escopo, gerar) {
      if (!dispositivos.has(escopo)) dispositivos.set(escopo, gerar())
      return dispositivos.get(escopo)!
    },
    async exclusivo(chave, executar) {
      if (bloqueios.has(chave)) throw new Error('Há um envio em outra aba.')
      bloqueios.add(chave)
      try {
        return await executar()
      } finally {
        bloqueios.delete(chave)
      }
    },
    async porOrdem(chave) {
      return clonar(registros.get(chave))
    },
    async porRevisao(indice) {
      return clonar([...registros.values()].find((r) => r.indiceRevisao === indice))
    },
    async porEvidencia(indice) {
      return clonar(
        [...registros.values()].find((r) =>
          r.arquivos.some((a) => r.escopo + ':arquivo:' + a.id === indice),
        ),
      )
    },
    async atualizar(chave, alterar) {
      const novo = alterar(clonar(registros.get(chave)))
      registros.set(chave, clonar(novo))
      return clonar(novo)
    },
  }
  const carregar = vi.fn(async () => clonar(dados))
  const salvar = vi.fn(async () => ({ versaoLock: 2 }))
  const http: RepositorioExecucaoChecklist<unknown> = {
    carregar,
    salvar,
    enviarEvidencia: vi.fn(),
    removerEvidencia: vi.fn(),
  }
  const aplicar = vi.fn<TransporteContinuidade['aplicar']>(async () => ({
    estado: 'APPLIED',
    versao: 2,
    recibo: '{"version":2}',
  }))
  const registrarDispositivo = vi.fn(async () => {})
  let sequencia = 0,
    contexto = 'ator-a:frente-a'
  const criar = () =>
    criarContinuidadeChecklist(
      http,
      armazenamento,
      {
        aplicar,
        registrarDispositivo,
        registrar: async (pedido) => ({ versao: pedido.versaoBase + 1 }),
        baixarArquivo: vi.fn(),
        lerArquivo: async (id, arquivo) => {
          const foto = arquivo as { name: string; type: string; bytes: ArrayBuffer }
          return { id, nome: foto.name, tipo: foto.type, conteudo: foto.bytes }
        },
      },
      () => contexto,
      () => `id-${++sequencia}`,
    )
  return {
    registros,
    armazenamento,
    carregar,
    salvar,
    aplicar,
    registrarDispositivo,
    criar,
    trocarContexto: (valor: string) => {
      contexto = valor
    },
  }
}
const resposta = { item: { condicao: 'CONFORME' as const, observacao: 'Conferido em campo' } }
describe('continuidade da mesma execução', () => {
  it('recusa descarte se outra aba editar enquanto o servidor está sendo consultado', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    await servico.operacional.salvar('rev', 1, resposta)
    c.carregar.mockImplementationOnce(async () => {
      await c.criar().operacional.salvar('rev', 2, {
        item: { condicao: 'CONFORME', observacao: 'Mais recente em outra aba' },
      })
      return structuredClone(dados)
    })
    await expect(servico.descartar('os', true)).rejects.toThrow('mudou')
    const registro = await servico.exportar('os')
    expect(registro.modo).toBe('LOCAL')
    expect(registro.operacoes.every((op) => op.estado === 'PENDING')).toBe(true)
  })
  it('expõe rejeição como estado próprio e mantém o recibo e a fila para resolução', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    await servico.operacional.salvar('rev', 1, resposta)
    c.aplicar.mockResolvedValue({ estado: 'REJECTED', recibo: '{"code":"INVALID_RESPONSE"}' })
    await expect(servico.sincronizar('os')).rejects.toThrow('resolução explícita')
    const carregado = await servico.operacional.carregar('os')
    expect(carregado.continuidade?.fila).toEqual([
      expect.objectContaining({ tipo: 'RESPOSTAS', estado: 'REJECTED' }),
    ])
    expect((await servico.exportar('os')).operacoes[0].recibo).toBe('{"code":"INVALID_RESPONSE"}')
  })
  it('reutiliza a identidade de dispositivo ao preparar outra ordem no mesmo contexto', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    c.carregar.mockResolvedValue({
      ...dados,
      inspecao: { ...dados.inspecao, id: 'outra' },
      revisao: { ...dados.revisao, id: 'outra-revisao' },
    })
    await c.criar().preparar('outra')
    const registros = [...c.registros.values()]
    expect(registros[0].dispositivoId).toBe(registros[1].dispositivoId)
  })
  it('exporta separadamente a edição obsoleta da tela sem reescrever a fila persistida', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    await servico.operacional.salvar('rev', 1, resposta)
    const snapshot = await servico.exportar('os')
    const edicao = {
      item: { condicao: 'CONFORME' as const, observacao: 'Edição ainda não persistida' },
    }
    const blob = exportarExecucaoPreparada(snapshot, edicao)
    const texto = await new Promise<string>((resolve, reject) => {
      const leitor = new FileReader()
      leitor.onload = () => resolve(String(leitor.result))
      leitor.onerror = reject
      leitor.readAsText(blob)
    })
    const exportado = JSON.parse(texto)
    expect(exportado.edicaoNaoPersistida).toEqual(edicao)
    expect(exportado.dados.respostas).toEqual(resposta)
    expect(exportado.operacoes[0].respostas).toEqual(resposta)
  })
  it('não sai do modo local se outra aba criou uma operação durante a leitura central', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    c.carregar.mockImplementationOnce(async () => {
      await c.criar().operacional.salvar('rev', 1, resposta)
      return structuredClone(dados)
    })
    await expect(servico.sincronizar('os')).rejects.toThrow('fila mudou')
    expect((await servico.operacional.carregar('os')).respostas).toEqual(resposta)
  })
  it('não arquiva uma operação cujo envio ainda está em andamento', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    await servico.operacional.salvar('rev', 1, resposta)
    let concluir!: (valor: { estado: 'APPLIED'; versao: number; recibo: string }) => void
    c.aplicar.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          concluir = resolve
        }),
    )
    const sincronizacao = servico.sincronizar('os')
    await vi.waitFor(() => expect(c.aplicar).toHaveBeenCalledOnce())
    await expect(c.criar().descartar('os', true)).rejects.toThrow('envio')
    concluir({ estado: 'APPLIED', versao: 2, recibo: '{"version":2}' })
    await sincronizacao
  })
  it('mantém filas imutáveis durante duas sincronizações concorrentes', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    await servico.operacional.salvar('rev', 1, resposta)
    c.aplicar.mockResolvedValue({ estado: 'CONFLICT', recibo: '{"code":"VERSION_CONFLICT"}' })
    await Promise.allSettled([servico.sincronizar('os'), c.criar().sincronizar('os')])
    expect([...c.registros.values()][0].operacoes[0].estado).toBe('CONFLICT')
    await expect(servico.operacional.salvar('rev', 2, resposta)).rejects.toThrow('conflito')
  })
  it('persiste os bytes de uma foto junto da operação sem fazer upload offline', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    await servico.operacional.salvar('rev', 1, resposta)
    const arquivo = {
      name: 'campo.png',
      type: 'image/png',
      bytes: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]).buffer,
    }
    const recibo = await servico.operacional.enviarEvidencia('rev', 'item', arquivo, 2, resposta)
    expect(recibo.versaoLock).toBe(3)
    expect((await c.criar().operacional.carregar('os')).respostas.item.evidencias).toContainEqual({
      id: recibo.id,
      nome: 'campo.png',
    })
    expect(c.aplicar).not.toHaveBeenCalled()
  })
  it('prepara a revisão existente e recupera a edição local em outra instância sem HTTP', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    expect(await servico.operacional.salvar('rev', 1, resposta)).toMatchObject({
      versaoLock: 2,
      continuidade: { pendentes: 1 },
    })
    const recuperado = await c.criar().operacional.carregar('os')
    expect(recuperado.inspecao.id).toBe('os')
    expect(recuperado.revisao.id).toBe('rev')
    expect(recuperado.respostas).toEqual(resposta)
    expect(recuperado.continuidade).toMatchObject({ local: true, pendentes: 1, versaoCentral: 1 })
    expect(c.carregar).toHaveBeenCalledTimes(1)
    expect(c.salvar).not.toHaveBeenCalled()
  })
  it('reenvia o mesmo UUID e corpo após perder ACK e só confirma após persistir recibo', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    await servico.operacional.salvar('rev', 1, resposta)
    c.aplicar.mockRejectedValueOnce(new Error('ACK perdido'))
    await expect(servico.sincronizar('os')).rejects.toThrow('ACK perdido')
    const operacao = c.aplicar.mock.calls[0][1]
    expect([...c.registros.values()][0].operacoes[0].estado).toBe('SENDING')
    c.carregar.mockResolvedValue({
      ...dados,
      respostas: resposta,
      revisao: { ...dados.revisao, versaoLock: 2 },
    })
    await c.criar().sincronizar('os')
    expect(c.aplicar.mock.calls[1][1]).toMatchObject({
      id: operacao.id,
      versaoBase: 1,
      respostas: resposta,
    })
    const registro = [...c.registros.values()][0]
    expect(registro.operacoes[0]).toMatchObject({ estado: 'ACKNOWLEDGED', recibo: '{"version":2}' })
    expect(registro.modo).toBe('CENTRAL')
  })
  it('preserva conflito e conteúdo sem trocar versão-base nem repetir escrita automaticamente', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    await servico.operacional.salvar('rev', 1, resposta)
    c.aplicar.mockResolvedValue({ estado: 'CONFLICT', recibo: '{"code":"VERSION_CONFLICT"}' })
    await expect(servico.sincronizar('os')).rejects.toThrow('resolução explícita')
    await expect(servico.sincronizar('os')).rejects.toThrow('resolução explícita')
    expect(c.aplicar).toHaveBeenCalledTimes(1)
    const registro = [...c.registros.values()][0]
    expect(registro.dados.respostas).toEqual(resposta)
    expect(registro.operacoes[0]).toMatchObject({ versaoBase: 1, estado: 'CONFLICT' })
    expect((await servico.operacional.carregar('os')).continuidade?.conflito).toBe(true)
  })
  it('não mistura filas de atores/frentes nem reclassifica cópia antiga como outra inspeção', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    await servico.operacional.salvar('rev', 1, resposta)
    c.trocarContexto('ator-b:frente-b')
    expect((await servico.operacional.carregar('os')).continuidade).toBeUndefined()
    expect(c.registros.size).toBe(1)
    c.trocarContexto('ator-a:frente-a')
    expect((await servico.operacional.carregar('os')).respostas).toEqual(resposta)
  })
  it('rejeita duas edições na mesma versão local sem sobrescrever o vencedor', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    const resultados = await Promise.allSettled([
      servico.operacional.salvar('rev', 1, resposta),
      servico.operacional.salvar('rev', 1, {
        item: { condicao: 'CONFORME', observacao: 'Outro conteúdo' },
      }),
    ])
    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(resultados.filter((r) => r.status === 'rejected')).toHaveLength(1)
    expect([...c.registros.values()][0].operacoes).toHaveLength(1)
  })
  it('não confirma salvamento quando a transação de armazenamento falha', async () => {
    const c = cenario(),
      servico = c.criar()
    await servico.preparar('os')
    vi.spyOn(c.armazenamento, 'atualizar').mockRejectedValueOnce(new Error('Quota esgotada'))
    await expect(servico.operacional.salvar('rev', 1, resposta)).rejects.toThrow('Quota esgotada')
    const registro = [...c.registros.values()][0]
    expect(registro.dados.respostas).toEqual({})
    expect(registro.operacoes).toHaveLength(0)
  })
})
