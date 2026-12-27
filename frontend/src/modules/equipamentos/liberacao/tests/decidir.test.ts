import { expect, it, vi } from 'vitest'
import { criarLiberacao } from '../application/decidir'
import type {
  ComandoUso,
  DecisaoUso,
  EstadoUso,
  PendenciaUso,
  TransporteUso,
} from '../domain/dados'
const draft = {
  equipmentId: 'eq',
  revisionId: 'rev',
  expectedEquipmentVersion: 3,
  released: true,
  reason: 'Após verificação',
}
const status: EstadoUso = {
  equipmentId: 'eq',
  equipmentVersion: 3,
  state: 'BLOCKED',
  reason: 'DECISION',
  evaluatedAt: '2026-12-26T12:00:00Z',
  latestDecision: null,
  history: { items: [], total: 0, hasNext: false },
}
function ambiente() {
  const dados = new Map<string, ComandoUso>()
  const armazenamento: PendenciaUso = {
    ler: (chave) => dados.get(chave) ?? null,
    guardar: (chave, valor) => {
      dados.set(chave, valor)
    },
    remover: (chave) => {
      dados.delete(chave)
    },
    exclusivo: async (_chave, acao) => acao(),
  }
  let identidade = { id: 'ator', frenteId: 'frente' }
  const http: TransporteUso = {
    consultar: vi.fn(async () => status),
    decidir: vi.fn(async (c) => ({
      id: c.id,
      equipmentId: c.equipmentId,
      revisionId: c.revisionId,
      orderId: 'os',
      actorName: 'Gestor',
      equipmentVersion: c.expectedEquipmentVersion + 1,
      released: c.released,
      reason: c.reason,
      decidedAt: '2026-12-26T12:00:00Z',
    })),
  }
  const servico = criarLiberacao(
    http,
    armazenamento,
    () => identidade,
    () => 'comando',
  )
  return {
    dados,
    armazenamento,
    http,
    servico,
    trocar: () => {
      identidade = { id: 'outro', frenteId: 'outra' }
    },
  }
}
it('falha de quota impede o envio e mantém intacta outra decisão preservada', async () => {
  const a = ambiente()
  vi.spyOn(a.armazenamento, 'guardar').mockImplementation(() => {
    throw new Error('Quota indisponível')
  })
  await expect(a.servico.decidir(draft)).rejects.toThrow('Quota indisponível')
  expect(a.http.decidir).not.toHaveBeenCalled()
})
it('mudança de contexto após commit conserva o comando para recuperar o ACK no contexto original', async () => {
  const a = ambiente()
  const enviar = a.http.decidir
  a.http.decidir = vi.fn(async (c) => {
    const recibo = await enviar(c)
    a.trocar()
    return recibo
  })
  await expect(a.servico.decidir(draft)).rejects.toThrow('O contexto mudou')
  expect(a.dados.get('ator:frente:eq')?.id).toBe('comando')
  expect(a.servico.pendente('eq')).toBeNull()
})
it('recibo divergente e nova intenção não substituem a decisão aguardando confirmação', async () => {
  const a = ambiente()
  vi.mocked(a.http.decidir).mockResolvedValue({ id: 'outro' } as DecisaoUso)
  await expect(a.servico.decidir(draft)).rejects.toThrow('O recibo não corresponde')
  await expect(a.servico.decidir({ ...draft, released: false })).rejects.toThrow(
    'Há uma decisão pendente diferente',
  )
  expect(a.servico.pendente('eq')).toMatchObject({ id: 'comando', released: true })
  expect(a.http.decidir).toHaveBeenCalledTimes(1)
})
it('descarte exige confirmação e consulta central bem sucedida antes de remover conteúdo', async () => {
  const a = ambiente()
  a.armazenamento.guardar('ator:frente:eq', { ...draft, id: 'comando' })
  await expect(a.servico.descartar('eq', 'comando', false)).rejects.toThrow('Confirme')
  vi.mocked(a.http.consultar).mockRejectedValueOnce(new Error('Sem conexão'))
  await expect(a.servico.descartar('eq', 'comando', true)).rejects.toThrow('Sem conexão')
  expect(a.servico.pendente('eq')?.id).toBe('comando')
  await a.servico.descartar('eq', 'comando', true)
  expect(a.servico.pendente('eq')).toBeNull()
})
