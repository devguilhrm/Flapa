import { describe, expect, it, vi } from 'vitest'
import { criarInicioAvulso } from '../application/iniciar-avulsa'
import type {
  AberturaPendente,
  RepositorioAberturaPendente,
  IniciarInspecaoAvulsa,
} from '../domain/abertura-avulsa'

const comando = {
  id: 'os',
  revisaoId: 'revisao',
  equipamentoId: 'maquina',
  checklistVersionId: 'checklist',
}
function cenario() {
  const registros = new Map<string, AberturaPendente>(),
    bloqueios = new Set<string>()
  let contexto = 'ator-a:frente-a'
  const armazenamento: RepositorioAberturaPendente = {
    ler: (chave) => structuredClone(registros.get(chave) ?? null),
    guardar: (chave, registro) => {
      registros.set(chave, structuredClone(registro))
    },
    remover: (chave) => {
      registros.delete(chave)
    },
    async exclusivo(chave, executar) {
      if (bloqueios.has(chave)) throw new Error('Há outro envio em andamento.')
      bloqueios.add(chave)
      try {
        return await executar()
      } finally {
        bloqueios.delete(chave)
      }
    },
  }
  const enviar = vi.fn<IniciarInspecaoAvulsa>(async (pedido) => ({
    ordemId: pedido.id,
    revisaoId: pedido.revisaoId,
  }))
  const criar = () => criarInicioAvulso(enviar, armazenamento, () => contexto)
  return {
    criar,
    enviar,
    registros,
    armazenamento,
    trocar: (valor: string) => {
      contexto = valor
    },
  }
}
describe('abertura preservada antes do envio', () => {
  it('retoma a identidade após perder ACK e bloqueia uma abertura diferente enquanto há incerteza', async () => {
    const c = cenario()
    c.enviar.mockRejectedValueOnce(new Error('ACK perdido'))
    await expect(c.criar().iniciar(comando)).rejects.toThrow('ACK perdido')
    const retomada = c.criar()
    expect(retomada.pendente()?.comando).toEqual(comando)
    await expect(retomada.iniciar({ ...comando, id: 'outra' })).rejects.toThrow('abertura pendente')
    expect(c.enviar).toHaveBeenCalledTimes(1)
    await retomada.iniciar({
      checklistVersionId: 'checklist',
      equipamentoId: 'maquina',
      revisaoId: 'revisao',
      id: 'os',
    })
    expect(c.enviar.mock.calls[1][0]).toEqual(comando)
    expect(retomada.pendente()).toBeNull()
  })
  it('não envia se não conseguir preservar o comando no dispositivo', async () => {
    const c = cenario()
    vi.spyOn(c.armazenamento, 'guardar').mockImplementation(() => {
      throw new Error('Sem espaço')
    })
    await expect(c.criar().iniciar(comando)).rejects.toThrow('Sem espaço')
    expect(c.enviar).not.toHaveBeenCalled()
  })
  it('só admite trocar o comando depois de recusa terminal e correção explícita', async () => {
    const c = cenario(),
      fluxo = c.criar()
    c.enviar.mockRejectedValueOnce(
      Object.assign(new Error('Checklist incompatível'), { status: 422 }),
    )
    await expect(fluxo.iniciar(comando)).rejects.toThrow('incompatível')
    expect(c.criar().pendente()?.rejeitada).toBe(true)
    await expect(fluxo.iniciar(comando)).rejects.toThrow('Corrija explicitamente')
    await fluxo.corrigir()
    await expect(fluxo.iniciar({ ...comando, id: 'nova-os' })).resolves.toMatchObject({
      ordemId: 'nova-os',
    })
  })
  it('não limpa a abertura de outro contexto quando a resposta atrasada retorna', async () => {
    const c = cenario()
    let responder!: (recibo: { ordemId: string; revisaoId: string }) => void
    c.enviar.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          responder = resolve
        }),
    )
    const envio = c.criar().iniciar(comando)
    await vi.waitFor(() => expect(c.enviar).toHaveBeenCalledOnce())
    c.trocar('ator-b:frente-b')
    expect(c.criar().pendente()).toBeNull()
    c.registros.set('ator-b:frente-b', {
      comando: { ...comando, id: 'outra-os' },
      rejeitada: false,
    })
    responder({ ordemId: 'os', revisaoId: 'revisao' })
    await expect(envio).rejects.toThrow('contexto mudou')
    expect(c.criar().pendente()?.comando.id).toBe('outra-os')
    c.trocar('ator-a:frente-a')
    expect(c.criar().pendente()?.comando).toEqual(comando)
  })
  it('serializa a abertura entre abas e preserva comando sem recibo coincidente', async () => {
    const c = cenario()
    let responder!: (recibo: { ordemId: string; revisaoId: string }) => void
    c.enviar.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          responder = resolve
        }),
    )
    const envio = c.criar().iniciar(comando)
    await vi.waitFor(() => expect(c.enviar).toHaveBeenCalledOnce())
    await expect(c.criar().iniciar(comando)).rejects.toThrow('outro envio')
    responder({ ordemId: 'divergente', revisaoId: 'revisao' })
    await expect(envio).rejects.toThrow('Recibo da abertura divergente')
    expect(c.criar().pendente()?.comando).toEqual(comando)
  })
})
