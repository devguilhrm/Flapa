import type { ComandoUso, PendenciaUso, TransporteUso } from '../domain/dados'
export function criarLiberacao(
  http: TransporteUso,
  pendencias: PendenciaUso,
  contexto: () => { id: string; frenteId?: string } | null,
  uuid: () => string,
) {
  function chave(eq: string) {
    const c = contexto()
    if (!c?.id || !c.frenteId) throw new Error('Selecione usuário e frente.')
    return `${c.id}:${c.frenteId}:${eq}`
  }
  function conferir(eq: string, antes: string) {
    if (chave(eq) !== antes)
      throw new Error('O contexto mudou. Retome a decisão no contexto original.')
  }
  return {
    pendente: (eq: string) => pendencias.ler(chave(eq)),
    async consultar(eq: string, signal?: AbortSignal) {
      const c = chave(eq)
      const dados = await http.consultar(eq, signal)
      conferir(eq, c)
      return dados
    },
    async decidir(draft: Omit<ComandoUso, 'id'>) {
      const c = chave(draft.equipmentId)
      return pendencias.exclusivo(c, async () => {
        conferir(draft.equipmentId, c)
        if (!draft.reason.trim() || draft.reason.length > 4000)
          throw new Error('Informe motivo de até 4000 caracteres.')
        const anterior = pendencias.ler(c)
        if (
          anterior &&
          (anterior.revisionId !== draft.revisionId ||
            anterior.expectedEquipmentVersion !== draft.expectedEquipmentVersion ||
            anterior.released !== draft.released ||
            anterior.reason !== draft.reason.trim())
        )
          throw new Error('Há uma decisão pendente diferente. Consulte antes de alterar.')
        const comando = anterior ?? { ...draft, reason: draft.reason.trim(), id: uuid() }
        if (!anterior) pendencias.guardar(c, comando)
        const recibo = await http.decidir(comando)
        conferir(draft.equipmentId, c)
        if (recibo.id !== comando.id) throw new Error('O recibo não corresponde à decisão enviada.')
        pendencias.remover(c)
        return recibo
      })
    },
    async descartar(eq: string, id: string, confirmado: boolean) {
      if (!confirmado) throw new Error('Confirme o descarte da decisão local.')
      const c = chave(eq)
      return pendencias.exclusivo(c, async () => {
        const estado = await http.consultar(eq)
        conferir(eq, c)
        if (pendencias.ler(c)?.id !== id)
          throw new Error('A decisão pendente mudou. Atualize a consulta.')
        pendencias.remover(c)
        return estado
      })
    },
  }
}
