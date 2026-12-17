import { useState } from 'react'
import { continuidadeChecklist } from '../../../../../app/composicao/execucao-checklist'
import type { DadosExecucaoChecklist } from '../../domain/dados'

export function ContinuidadeChecklist({
  dados,
  bloqueado,
  recarregar,
}: {
  dados: DadosExecucaoChecklist
  bloqueado: boolean
  recarregar: () => Promise<void>
}) {
  const [ocupado, definirOcupado] = useState(false)
  const [erro, definirErro] = useState('')
  async function executar(sincronizar: boolean) {
    if (ocupado || bloqueado) return
    definirOcupado(true)
    definirErro('')
    try {
      if (sincronizar) await continuidadeChecklist.sincronizar(dados.inspecao.id)
      else await continuidadeChecklist.preparar(dados.inspecao.id)
      await recarregar()
    } catch (falha) {
      definirErro(
        falha instanceof Error ? falha.message : 'Não foi possível preparar a continuidade.',
      )
      if (dados.continuidade?.local) await recarregar()
    } finally {
      definirOcupado(false)
    }
  }
  const local = dados.continuidade?.local === true
  return (
    <section className="panel" aria-label="Continuidade da execução">
      <h2>Local e servidor</h2>
      <p>
        {local
          ? 'Edição no dispositivo. O servidor ainda não confirmou as alterações.'
          : 'Execução central. Prepare uma cópia antes de editar sem conexão.'}
      </p>
      {dados.continuidade && (
        <p>
          Base central {dados.continuidade.versaoCentral} · {dados.continuidade.pendentes} operações
          pendentes
        </p>
      )}
      <button
        type="button"
        className="button secondary"
        disabled={bloqueado || ocupado}
        onClick={() => void executar(local)}
      >
        {ocupado
          ? 'Processando continuidade…'
          : local
            ? 'Sincronizar e usar servidor'
            : 'Preparar edição offline'}
      </button>
      {erro && <p role="alert">{erro}</p>}
    </section>
  )
}
