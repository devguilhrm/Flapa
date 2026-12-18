import '../../../../../components/status/selos-operacionais.css'
import { useRef } from 'react'
import { Icone, IconeEquipamento } from '../../../../../components/Icone'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { useInspecoes } from '../hooks/useInspecoes'
import { rotulosSituacao, type FiltroInspecao } from '../../domain/consulta'
import { useRolagemFiltros } from '../hooks/useRolagemFiltros'
import { FiltrosConsulta } from './FiltrosConsulta'
import { DetalhesRegistro } from './DetalhesRegistro'
import { RegistroDeslizavel } from './RegistroDeslizavel'
import { filtrosInspecao } from './opcoes'

export function RegistrosInspecoes({ estado }: { estado: ReturnType<typeof useInspecoes> }) {
  const { contagens, inspecoesVisiveis, termo, definirTermo, filtro, definirFiltro } = estado
  const {
    filtrosInspecao: criterios,
    definirFiltrosInspecao,
    opcoesEquipamentosInspecoes,
    temFiltrosInspecao,
    limparFiltrosInspecao,
  } = estado
  const painel = useRolagemFiltros(JSON.stringify([termo, filtro, criterios]))
  const gesto = useRef<{ id: number; x: number; y: number; horizontal: boolean } | null>(null)
  const suprimirClique = useRef(false)
  return (
    <section
      id="painel-registros"
      ref={painel}
      className="painel-aba-inspecoes"
      role="tabpanel"
      aria-labelledby="aba-registros"
    >
      <section className="painel-lista-inspecoes" aria-label="Lista de inspeções">
        <div
          className="bloco-registros-inspecoes panorama-registros"
          role="group"
          aria-label="Panorama de inspeções"
        >
          <div className="cabecalho-lista-inspecoes">
            <div>
              <h2>Registros de inspeção</h2>
              <p>Busque por código, equipamento ou responsável.</p>
            </div>
          </div>
          <section className="resumo-inspecoes" aria-label="Resumo de inspeções">
            <article className="cartao-resumo-inspecao" data-situacao="">
              <span>
                <Icone nome="inspecoes" tamanho={18} />
                Total de registros
              </span>
              <strong>{contagens.total}</strong>
              <small>Inspeções registradas</small>
            </article>
            <article className="cartao-resumo-inspecao" data-situacao="EM_ANDAMENTO">
              <span>
                <Icone nome="manutencao" tamanho={18} />
                Em execução
              </span>
              <strong>{contagens.emAndamento}</strong>
              <small>Inspeções iniciadas pelos técnicos</small>
            </article>
            <article className="cartao-resumo-inspecao" data-situacao="AGUARDANDO_VALIDACAO">
              <span>
                <Icone nome="relogio" tamanho={18} />
                Aguardando validação
              </span>
              <strong>{contagens.aguardando}</strong>
              <small>Para conferência</small>
            </article>
            <article className="cartao-resumo-inspecao" data-situacao="CONCLUIDA">
              <span>
                <Icone nome="checklist" tamanho={18} />
                Concluídas
              </span>
              <strong>{contagens.concluidas}</strong>
              <small>Inspeções finalizadas</small>
            </article>
            <article className="cartao-resumo-inspecao" data-situacao="CANCELADA">
              <span>
                <Icone nome="cancelar" tamanho={18} />
                Canceladas
              </span>
              <strong>{contagens.canceladas}</strong>
              <small>Registros cancelados</small>
            </article>
          </section>
        </div>
        <div
          className="bloco-registros-inspecoes filtros-registros"
          role="group"
          aria-label="Filtros de inspeções"
        >
          <div className="controles-consulta-inspecoes">
            <label className="busca-inspecoes">
              <Icone nome="busca" tamanho={19} />
              <input
                type="search"
                value={termo}
                onChange={(evento) => definirTermo(evento.target.value)}
                placeholder="Buscar inspeção..."
                aria-label="Buscar inspeção"
              />
            </label>
          </div>

          <FiltrosConsulta
            filtros={criterios}
            aoAlterar={definirFiltrosInspecao}
            equipamentos={opcoesEquipamentosInspecoes}
            rotuloPeriodo="Filtrar inspeções por período"
          />

          <AbasDeslizantes
            filtro
            className="filtros-operacao"
            rotulo="Filtrar inspeções por situação"
            valor={filtro}
            aoAlterar={(valor) => definirFiltro(valor as FiltroInspecao)}
            opcoes={filtrosInspecao.map((item) => ({ valor: item.valor, rotulo: item.rotulo }))}
          />
        </div>
        <div
          className="bloco-registros-inspecoes resultados-registros"
          role="group"
          aria-label="Resultados de inspeções"
          onPointerDownCapture={(evento) => {
            if (evento.button !== 0 || evento.isPrimary === false) {
              gesto.current = null
              return
            }
            suprimirClique.current = false
            if (
              evento.target instanceof Element &&
              evento.target.closest(
                'input, textarea, select, button, a, summary, .t-tabs, [contenteditable="true"]',
              )
            )
              return
            gesto.current = {
              id: evento.pointerId,
              x: evento.clientX,
              y: evento.clientY,
              horizontal: false,
            }
            evento.stopPropagation()
          }}
          onPointerMoveCapture={(evento) => {
            const inicio = gesto.current
            if (!inicio || inicio.id !== evento.pointerId) return
            const dx = evento.clientX - inicio.x
            const dy = evento.clientY - inicio.y
            if (!inicio.horizontal) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return
              if (Math.abs(dx) <= Math.abs(dy) * 1.5) {
                gesto.current = null
                return
              }
              inicio.horizontal = true
              evento.currentTarget.setPointerCapture?.(evento.pointerId)
            }
            evento.preventDefault()
            evento.stopPropagation()
            evento.currentTarget.style.setProperty(
              '--registros-arraste',
              `${Math.max(-28, Math.min(28, dx * 0.15))}px`,
            )
          }}
          onPointerUpCapture={(evento) => {
            const inicio = gesto.current
            gesto.current = null
            evento.currentTarget.style.removeProperty('--registros-arraste')
            if (evento.currentTarget.hasPointerCapture?.(evento.pointerId))
              evento.currentTarget.releasePointerCapture(evento.pointerId)
            if (!inicio || inicio.id !== evento.pointerId) return
            const dx = evento.clientX - inicio.x
            const dy = evento.clientY - inicio.y
            if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy) * 1.5) return
            suprimirClique.current = true
            evento.stopPropagation()
            const indice = filtrosInspecao.findIndex((item) => item.valor === filtro)
            const proximo = filtrosInspecao[indice + (dx < 0 ? 1 : -1)]
            if (proximo) definirFiltro(proximo.valor)
          }}
          onPointerCancel={(evento) => {
            gesto.current = null
            evento.currentTarget.style.removeProperty('--registros-arraste')
          }}
          onLostPointerCapture={(evento) => {
            if (evento.target !== evento.currentTarget) return
            gesto.current = null
            evento.currentTarget.style.removeProperty('--registros-arraste')
          }}
          onClickCapture={(evento) => {
            if (!suprimirClique.current || evento.detail === 0) return
            evento.preventDefault()
            evento.stopPropagation()
            suprimirClique.current = false
          }}
        >
          <div className="recorte-inspecoes">
            <span role="status">
              {inspecoesVisiveis.length} resultado{inspecoesVisiveis.length === 1 ? '' : 's'}
            </span>
            {temFiltrosInspecao && (
              <button
                type="button"
                className="botao-limpar-filtros"
                onClick={limparFiltrosInspecao}
              >
                Limpar filtros
              </button>
            )}
          </div>
          {inspecoesVisiveis.length ? (
            <div className="lista-cartoes-inspecoes">
              {inspecoesVisiveis.map((inspecao) => (
                <RegistroDeslizavel
                  key={inspecao.id}
                  codigo={inspecao.codigo}
                  aoRemover={() => estado.removerRegistro('inspecao', inspecao.id, inspecao.codigo)}
                >
                  <article
                    className="cartao-inspecao"
                    data-situacao={inspecao.situacao}
                    key={inspecao.id}
                  >
                    <div className="identidade-inspecao">
                      <span className="codigo-inspecao">
                        <Icone nome="inspecoes" tamanho={15} />
                        {inspecao.codigo}
                      </span>
                      <span className={`selo-inspecao situacao-${inspecao.situacao.toLowerCase()}`}>
                        {rotulosSituacao[inspecao.situacao]}
                      </span>
                    </div>
                    <h3 className="identidade-frota">
                      <IconeEquipamento categoria={inspecao.equipamento?.categoria} />
                      <span>
                        <strong>{inspecao.equipamento?.frota ?? 'Equipamento'}</strong>
                        <small>
                          {inspecao.equipamento
                            ? `${inspecao.equipamento.fabricante} ${inspecao.equipamento.modelo}`
                            : 'Cadastro indisponível'}
                        </small>
                      </span>
                    </h3>
                    <div className="progresso-linha-inspecao">
                      <span>
                        <Icone nome="manutencao" tamanho={15} />
                        Progresso
                      </span>
                      <strong>{inspecao.progresso}%</strong>
                      <div
                        role="progressbar"
                        aria-label={`Progresso da inspeção ${inspecao.codigo}`}
                        aria-valuenow={inspecao.progresso}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <i style={{ width: `${inspecao.progresso}%` }} />
                      </div>
                    </div>
                    <DetalhesRegistro>
                      <p className="tipo-inspecao">
                        <Icone nome="checklist" tamanho={16} />
                        {inspecao.titulo}
                      </p>
                      <dl className="detalhes-inspecao">
                        <div>
                          <dt>
                            <Icone nome="usuario" tamanho={15} />
                            Responsável
                          </dt>
                          <dd>{inspecao.responsavel}</dd>
                        </div>
                        <div>
                          <dt>
                            <Icone nome="calendario" tamanho={15} />
                            Iniciada
                          </dt>
                          <dd>{inspecao.iniciadaEm}</dd>
                        </div>
                      </dl>
                      {inspecao.situacao === 'EM_ANDAMENTO' && (
                        <p className="nota-registro-inspecao">
                          Execução em andamento pelo técnico responsável.
                        </p>
                      )}
                    </DetalhesRegistro>
                  </article>
                </RegistroDeslizavel>
              ))}
            </div>
          ) : (
            <div className="vazio-inspecoes">
              <strong>Nenhuma inspeção encontrada</strong>
              <span>Ajuste a busca ou selecione outro filtro.</span>
            </div>
          )}
        </div>
      </section>
    </section>
  )
}
