import '../../../../../components/status/selos-operacionais.css'
import { IconeEquipamento } from '../../../../../components/Icone'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { FiltroInspecao, useInspecoes } from '../hooks/useInspecoes'
import { rotulosSituacao } from '../hooks/useInspecoes'
import { filtrosInspecao } from './opcoes'
import { Link } from 'react-router-dom'

export function RegistrosInspecoes({ estado }: { estado: ReturnType<typeof useInspecoes> }) {
  const { contagens, inspecoesVisiveis, termo, definirTermo, filtro, definirFiltro } = estado
  return (
    <section
      id="painel-registros"
      className="painel-aba-inspecoes"
      role="tabpanel"
      aria-labelledby="aba-registros"
    >
      {estado.carregando && <p role="status">Carregando inspeções centrais…</p>}
      {estado.erroConsulta && (
        <div role="alert">
          <p>{estado.erroConsulta}</p>
          <button type="button" onClick={estado.recarregar}>
            Tentar novamente
          </button>
        </div>
      )}
      <section className="resumo-inspecoes" aria-label="Resumo de inspeções">
        <article className="cartao-resumo-inspecao" data-situacao="">
          <span>Total de registros</span>
          <strong>{contagens.total}</strong>
          <small>Inspeções registradas</small>
        </article>
        <article className="cartao-resumo-inspecao" data-situacao="EM_ANDAMENTO">
          <span>Em execução</span>
          <strong>{contagens.emAndamento}</strong>
          <small>Inspeções iniciadas pelos técnicos</small>
        </article>
        <article className="cartao-resumo-inspecao" data-situacao="AGUARDANDO_VALIDACAO">
          <span>{estado.demonstracao ? 'Aguardando validação' : 'Em aberto'}</span>
          <strong>{estado.demonstracao ? contagens.aguardando : contagens.emAberto}</strong>
          <small>{estado.demonstracao ? 'Para conferência' : 'Ainda não iniciadas'}</small>
        </article>
        <article className="cartao-resumo-inspecao" data-situacao="CONCLUIDA">
          <span>Concluídas</span>
          <strong>{contagens.concluidas}</strong>
          <small>Inspeções finalizadas</small>
        </article>
        <article className="cartao-resumo-inspecao" data-situacao="CANCELADA">
          <span>Canceladas</span>
          <strong>{contagens.canceladas}</strong>
          <small>Registros cancelados</small>
        </article>
      </section>
      <section className="painel-lista-inspecoes panel" aria-label="Lista de inspeções">
        <div className="cabecalho-lista-inspecoes">
          <div>
            <h2>Registros de inspeção</h2>
            <p>Busque por código, equipamento ou responsável.</p>
          </div>
          <label className="busca-inspecoes">
            <span aria-hidden="true">⌕</span>
            <input
              value={termo}
              onChange={(evento) => definirTermo(evento.target.value)}
              placeholder="Buscar inspeção..."
              aria-label="Buscar inspeção"
            />
          </label>
        </div>

        <AbasDeslizantes
          filtro
          className="filtros-operacao"
          rotulo="Filtrar inspeções por situação"
          valor={filtro}
          aoAlterar={(valor) => definirFiltro(valor as FiltroInspecao)}
          opcoes={filtrosInspecao.map((item) =>
            !estado.demonstracao && item.valor === 'AGUARDANDO_VALIDACAO'
              ? { valor: 'EM_ABERTO', rotulo: 'Em aberto' }
              : { valor: item.valor, rotulo: item.rotulo },
          )}
        />

        {inspecoesVisiveis.length ? (
          <div className="lista-cartoes-inspecoes">
            {inspecoesVisiveis.map((inspecao) => (
              <article
                className="cartao-inspecao"
                data-situacao={inspecao.situacao}
                key={inspecao.id}
              >
                <div className="identidade-inspecao">
                  <span className="codigo-inspecao">{inspecao.codigo}</span>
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
                <p className="tipo-inspecao">{inspecao.titulo}</p>
                {!estado.demonstracao && (
                  <Link to={`/inspecoes/${inspecao.id}/checklist`}>Abrir inspeção</Link>
                )}
                <dl className="detalhes-inspecao">
                  <div>
                    <dt>Responsável</dt>
                    <dd>{inspecao.responsavel}</dd>
                  </div>
                  <div>
                    <dt>Iniciada</dt>
                    <dd>{inspecao.iniciadaEm}</dd>
                  </div>
                </dl>
                <div className="progresso-linha-inspecao">
                  <span>Progresso</span>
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
                {inspecao.situacao === 'EM_ANDAMENTO' && (
                  <p className="nota-registro-inspecao">
                    Execução em andamento pelo técnico responsável.
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="vazio-inspecoes">
            <strong>Nenhuma inspeção encontrada</strong>
            <span>Ajuste a busca ou selecione outro filtro.</span>
          </div>
        )}
      </section>
    </section>
  )
}
