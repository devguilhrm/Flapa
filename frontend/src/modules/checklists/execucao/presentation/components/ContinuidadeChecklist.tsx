import { useState } from 'react'
import {
  continuidadeChecklist,
  exportarExecucaoPreparada,
} from '../../../../../app/composicao/execucao-checklist'
import type { DadosExecucaoChecklist } from '../../domain/dados'
import '../styles/ContinuidadeChecklist.css'
const nomesTipo = { RESPOSTAS: 'Respostas', FOTO: 'Foto', PREPARACAO: 'Preparação' }
const nomesEstado = {
  PENDING: 'Aguardando envio',
  SENDING: 'Envio sem confirmação; pode reenviar',
  ACKNOWLEDGED: 'Recebido no servidor',
  CONFLICT: 'Conflito de versão',
  REJECTED: 'Recusado pelo servidor',
  ARCHIVED: 'Arquivado por decisão do usuário',
}

export function ContinuidadeChecklist({
  dados,
  bloqueado,
  recarregar,
  aoOcupar,
  respostas,
}: {
  dados: DadosExecucaoChecklist
  bloqueado: boolean
  recarregar: () => Promise<void>
  aoOcupar?: (ocupado: boolean) => void
  respostas?: DadosExecucaoChecklist['respostas']
}) {
  const [ocupado, definirOcupado] = useState(false)
  const [erro, definirErro] = useState('')
  const [resolvendo, definirResolvendo] = useState(false)
  const [confirmado, definirConfirmado] = useState(false)
  async function executar(acao: 'PREPARAR' | 'SINCRONIZAR' | 'EXPORTAR' | 'DESCARTAR') {
    if (ocupado || (bloqueado && acao !== 'EXPORTAR')) return
    definirOcupado(true)
    aoOcupar?.(true)
    definirErro('')
    try {
      if (acao === 'EXPORTAR') {
        const registro = await continuidadeChecklist.exportar(dados.inspecao.id)
        const url = URL.createObjectURL(exportarExecucaoPreparada(registro, respostas))
        const link = document.createElement('a')
        link.href = url
        link.download = `flapa-${dados.inspecao.id}.json`
        document.body.append(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      } else {
        if (acao === 'SINCRONIZAR') await continuidadeChecklist.sincronizar(dados.inspecao.id)
        else if (acao === 'DESCARTAR')
          await continuidadeChecklist.descartar(dados.inspecao.id, confirmado)
        else await continuidadeChecklist.preparar(dados.inspecao.id)
        definirResolvendo(false)
        definirConfirmado(false)
        await recarregar()
      }
    } catch (falha) {
      definirErro(
        falha instanceof Error ? falha.message : 'Não foi possível preparar a continuidade.',
      )
      if (acao === 'PREPARAR' || acao === 'SINCRONIZAR') await recarregar()
    } finally {
      definirOcupado(false)
      aoOcupar?.(false)
    }
  }
  const local = dados.continuidade?.local === true
  return (
    <section className="continuidade-checklist panel" aria-label="Continuidade da execução">
      <h2>Local e servidor</h2>
      <p>
        {local
          ? 'Edição no dispositivo. O servidor ainda não confirmou as alterações.'
          : 'Execução central. Prepare uma cópia antes de editar sem conexão.'}
      </p>
      {dados.continuidade && (
        <p>
          Base central {dados.continuidade.versaoCentral} · {dados.continuidade.pendentes}{' '}
          {dados.continuidade.pendentes === 1 ? 'operação pendente' : 'operações pendentes'}
        </p>
      )}
      {!!dados.continuidade?.fila?.length && (
        <details>
          <summary>Consultar fila e recibos</summary>
          <p>Os recibos completos acompanham a exportação do conteúdo local.</p>
          <ol>
            {dados.continuidade.fila.map((op) => (
              <li key={op.id}>
                {nomesTipo[op.tipo]} · {nomesEstado[op.estado]}
              </li>
            ))}
          </ol>
        </details>
      )}
      <button
        type="button"
        className="button secondary"
        disabled={bloqueado || ocupado || dados.continuidade?.conflito}
        onClick={() => void executar(local ? 'SINCRONIZAR' : 'PREPARAR')}
      >
        {ocupado
          ? 'Processando continuidade…'
          : local
            ? 'Sincronizar e usar servidor'
            : 'Preparar edição offline'}
      </button>
      {local && (
        <>
          {dados.continuidade?.conflito && (
            <p role="alert">
              A fila tem conflito ou rejeição. Exporte o conteúdo e decida como prosseguir.
            </p>
          )}
          <button
            type="button"
            className="button secondary"
            disabled={ocupado}
            onClick={() => void executar('EXPORTAR')}
          >
            Exportar conteúdo local e fotos
          </button>
          <button
            type="button"
            className="button secondary"
            disabled={bloqueado || ocupado}
            onClick={() => definirResolvendo(!resolvendo)}
          >
            Resolver fila local
          </button>
          {resolvendo && (
            <div role="group" aria-label="Resolução da fila local">
              <p>
                Exporte antes de descartar. O descarte arquiva a fila e carrega os dados atuais do
                servidor; não substitui o conteúdo central.
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={confirmado}
                  disabled={ocupado}
                  onChange={(e) => definirConfirmado(e.target.checked)}
                />
                Entendo que a fila local será arquivada e usarei os dados do servidor.
              </label>
              <button
                type="button"
                className="button secondary"
                disabled={!confirmado || ocupado}
                onClick={() => void executar('DESCARTAR')}
              >
                Confirmar descarte e usar servidor
              </button>
            </div>
          )}
        </>
      )}
      {erro && <p role="alert">{erro}</p>}
    </section>
  )
}
