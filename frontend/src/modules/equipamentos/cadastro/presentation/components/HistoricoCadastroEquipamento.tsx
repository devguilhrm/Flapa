import { useEffect, useState } from 'react'
import { cadastroCentralEquipamentos } from '../../../../../app/composicao/equipamentos'
import type { HistoricoCadastro } from '../../domain/cadastro-central'
import { disponibilidades, situacoesOperacionais, type Equipamento } from '../../domain/dados'

const acoes: Record<string, string> = {
  CREATED: 'Cadastro',
  EDITED: 'Edição',
  TRANSFERRED: 'Transferência',
  DEACTIVATED: 'Baixa',
  REACTIVATED: 'Reativação',
  AVAILABILITY_CHANGED: 'Disponibilidade',
  OPERATION_CHANGED: 'Operação',
}
const dataHora = (valor: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Recife',
  }).format(new Date(valor))

export function HistoricoCadastroEquipamento({ equipamento }: { equipamento: Equipamento }) {
  const [dados, definirDados] = useState<HistoricoCadastro | null>(null)
  const [erro, definirErro] = useState('')
  const [tentativa, definirTentativa] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    definirDados(null)
    definirErro('')
    void cadastroCentralEquipamentos
      .historico(equipamento.id, controller.signal)
      .then((resultado) => {
        if (!controller.signal.aborted) definirDados(resultado)
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar o histórico.',
          )
      })
    return () => controller.abort()
  }, [equipamento.id, equipamento.versao, tentativa])
  return (
    <section className="equip-detalhe" aria-label={`Histórico central de ${equipamento.frota}`}>
      <h3>Histórico de lotação e cadastro</h3>
      {erro ? (
        <div role="alert">
          <p>{erro}</p>
          <button type="button" onClick={() => definirTentativa((valor) => valor + 1)}>
            Recarregar histórico
          </button>
        </div>
      ) : !dados ? (
        <p role="status">Consultando histórico…</p>
      ) : (
        <>
          <h4>Lotações autorizadas</h4>
          {!dados.lotacoes.length && <p>Nenhuma lotação disponível neste escopo.</p>}
          <ol>
            {dados.lotacoes.map((item) => (
              <li key={item.id}>
                <p>
                  Frente: <span>{item.frenteId}</span>
                </p>
                <p>
                  <time dateTime={item.inicio}>{dataHora(item.inicio)}</time> até{' '}
                  {item.fim ? <time dateTime={item.fim}>{dataHora(item.fim)}</time> : 'Atual'}
                </p>
              </li>
            ))}
          </ol>
          <h4>Alterações confirmadas</h4>
          {!dados.eventos.length && <p>Nenhuma alteração registrada.</p>}
          <ol>
            {dados.eventos.map((item) => (
              <li key={item.versao}>
                <p>
                  {acoes[item.acao] ?? item.acao} · versão {item.versao}
                </p>
                <p>
                  Ator: <span>{item.atorId}</span> ·{' '}
                  <time dateTime={item.ocorridoEm}>{dataHora(item.ocorridoEm)}</time>
                </p>
                {item.motivo && <p>{item.motivo}</p>}
                {item.disponibilidade && <p>{disponibilidades[item.disponibilidade]}</p>}
                {item.operacao && <p>{situacoesOperacionais[item.operacao]}</p>}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}
