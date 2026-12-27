import '../../../../../components/status/selos-operacionais.css'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { Icone, IconeEquipamento } from '../../../../../components/Icone'
import { CardResize } from '../../../../../components/layout/CardResize'
import { SecaoDados } from '../../../../../components/layout/SecaoDados'
import {
  diaAgenda,
  type Agendamento,
  type EquipamentoAgenda,
  type ModeloAgenda,
} from '../../../agenda/domain/dados'
import { FormularioAgendamento } from '../../../agenda/presentation/components/FormularioAgendamento'
import '../../../agenda/presentation/styles/CardAgenda.css'
import { rotulosCriticidade, rotulosNaoConformidade } from '../hooks/useInspecoes'
import '../styles/UltimasOcorrencias.css'

import type { OcorrenciaInspecao as Ocorrencia } from '../../domain/ocorrencia'

export function UltimasOcorrencias({
  itens,
  aoAbrir,
  aoVerTodas,
  titulo = 'Últimas ocorrências',
  equipamentos,
  modelos,
  aoSalvarAgendamento,
  limite = 3,
  ocultarVerTodas = false,
  acaoCabecalho,
  filtros,
}: {
  itens: Ocorrencia[]
  aoAbrir: (id: string) => void
  aoVerTodas: () => void
  titulo?: string
  equipamentos?: EquipamentoAgenda[]
  modelos?: ModeloAgenda[]
  aoSalvarAgendamento?: () => void
  limite?: number
  ocultarVerTodas?: boolean
  acaoCabecalho?: ReactNode
  filtros?: ReactNode
}) {
  const demonstracao = modoDemonstracao()
  const [agendar, definirAgendar] = useState<Ocorrencia | null>(null)
  const [salvo, definirSalvo] = useState<Agendamento | null>(null)
  const [confirmacao, definirConfirmacao] = useState<'loading' | 'success' | null>(null)
  const gatilho = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!confirmacao) return
    const timer = window.setTimeout(
      () => definirConfirmacao(confirmacao === 'loading' ? 'success' : null),
      confirmacao === 'loading' ? 420 : 1050,
    )
    return () => window.clearTimeout(timer)
  }, [confirmacao])
  function fechar() {
    definirAgendar(null)
    gatilho.current?.focus()
  }
  function salvar(item: Agendamento) {
    definirSalvo(item)
    definirConfirmacao('loading')
    fechar()
    aoSalvarAgendamento?.()
  }
  const itensExibidos = limite > 0 ? itens.slice(0, limite) : itens
  return (
    <SecaoDados
      titulo={titulo}
      descricao="Acompanhe o tratamento e a verificação."
      acao={
        acaoCabecalho ??
        (!ocultarVerTodas ? (
          <button className="link-secao" type="button" onClick={aoVerTodas}>
            Ver todas <Icone nome="seta" tamanho={16} />
          </button>
        ) : undefined)
      }
    >
      {filtros}
      <div
        className="tabela-secao-rolagem"
        role="region"
        aria-label="Últimas ocorrências por equipamento"
      >
        <table className="tabela-secao">
          <thead>
            <tr>
              <th>Equipamento</th>
              <th>Ocorrência</th>
              <th>Responsável</th>
              <th>Prazo</th>
              <th>Criticidade</th>
              <th>Situação</th>
              <th>
                <span className="visually-hidden">Ação</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {itensExibidos.map((item) => (
              <tr key={item.id}>
                <td data-label="Equipamento">
                  <span className="identidade-frota">
                    <IconeEquipamento categoria={item.categoria} />
                    <strong>{item.frota}</strong>
                  </span>
                </td>
                <td data-label="Ocorrência">
                  <button
                    className={`ocorrencia-titulo faixa-${item.criticidade.toLowerCase()}`}
                    type="button"
                    onClick={() => aoAbrir(item.id)}
                  >
                    {item.item}
                    <small>{item.tipoDefeito}</small>
                  </button>
                </td>
                <td data-label="Responsável">{item.responsavel || 'Não atribuído'}</td>
                <td data-label="Prazo">
                  {item.prazo && item.prazo !== 'A definir' ? item.prazo : 'Sem prazo'}
                </td>
                <td data-label="Criticidade">
                  <span
                    className={`selo-criticidade criticidade-${item.criticidade.toLowerCase()}`}
                  >
                    {item.criticidade === 'NAO_CLASSIFICADA'
                      ? 'Não classificada'
                      : rotulosCriticidade[item.criticidade]}
                  </span>
                </td>
                <td data-label="Situação">
                  <span className={`selo-inspecao estado-${item.situacao.toLowerCase()}`}>
                    {item.situacao === 'SEM_NC'
                      ? 'Sem NC materializada'
                      : rotulosNaoConformidade[item.situacao]}
                  </span>
                </td>
                <td>
                  <span className="ocorrencias-acoes">
                    {(demonstracao
                      ? equipamentos && modelos
                      : item.naoConformidadeId || item.central) && (
                      <button
                        className="square-button ocorrencias-agendar"
                        type="button"
                        aria-label={`Agendar inspeção para ${item.frota}`}
                        aria-expanded={agendar?.id === item.id}
                        aria-controls="ocorrencias-formulario-agenda"
                        onClick={(evento) => {
                          gatilho.current = evento.currentTarget
                          definirSalvo(null)
                          definirAgendar((atual) => (atual?.id === item.id ? null : item))
                        }}
                      >
                        <Icone nome="calendario" tamanho={18} />
                      </button>
                    )}
                    <button
                      className="square-button"
                      type="button"
                      aria-label={`Tratar ${item.codigo}`}
                      onClick={() => aoAbrir(item.id)}
                    >
                      <Icone nome="seta" tamanho={16} />
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!itensExibidos.length && (
        <p className="empty">Nenhuma ocorrência encontrada para os filtros selecionados.</p>
      )}
      <div
        id="ocorrencias-formulario-agenda"
        className="ocorrencias-formulario-wrap"
        onKeyDown={(evento) => {
          if (evento.key === 'Escape' && agendar) fechar()
        }}
      >
        <CardResize>
          {agendar && (
            <div className="ocorrencias-formulario-conteudo">
              <p className="ocorrencias-agenda-contexto">
                <IconeEquipamento categoria={agendar.categoria} />
                <span>
                  <strong>{agendar.frota}</strong>
                  <small>{agendar.item}</small>
                </span>
              </p>
              <FormularioAgendamento
                key={agendar.id}
                equipamentos={equipamentos ?? []}
                modelos={modelos ?? []}
                naoConformidadeId={
                  agendar.naoConformidadeId ?? (agendar.central ? agendar.id : undefined)
                }
                dia={diaAgenda(new Date())}
                equipamentoInicial={
                  agendar.naoConformidadeId || agendar.central
                    ? agendar.equipamentoId
                    : equipamentos?.find((equipamento) => equipamento.frota === agendar.frota)?.id
                }
                aoSalvar={salvar}
                aoCancelar={fechar}
              />
            </div>
          )}
        </CardResize>
      </div>
      {salvo && (
        <p className="ocorrencias-agenda-confirmacao" role="status">
          Inspeção de {salvo.frota} agendada {salvo.central ? 'no servidor' : 'neste dispositivo'}.
        </p>
      )}
      {confirmacao && (
        <div className="agenda-salvamento" role="status" aria-live="polite">
          <div className="agenda-salvamento-card">
            {confirmacao === 'loading' ? (
              <>
                <span className="agenda-salvamento-spinner" aria-hidden="true" />
                <span className="t-shimmer" data-text="Salvando inspeção">
                  Salvando inspeção
                </span>
              </>
            ) : (
              <>
                <span className="t-success-check" data-state="in" aria-hidden="true">
                  <svg
                    viewBox="0 0 48 48"
                    width="54"
                    height="54"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M11 25 21 34 38 15" />
                  </svg>
                </span>
                <strong>Inspeção salva</strong>
              </>
            )}
          </div>
        </div>
      )}
    </SecaoDados>
  )
}
