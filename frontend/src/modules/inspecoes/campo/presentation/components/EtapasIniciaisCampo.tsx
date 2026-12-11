import { useState } from 'react'
import { equipamentosCampo, gruposCampo } from '../../../../../app/composicao/campo'
import imgAlert from '../../../../../assets/inspecao-campo/imgAlert.svg'
import imgCheck from '../../../../../assets/inspecao-campo/imgCheck.svg'
import imgCheck1 from '../../../../../assets/inspecao-campo/imgCheck1.svg'
import imgSearch from '../../../../../assets/inspecao-campo/imgSearch.svg'
import { IconeEquipamento } from '../../../../../components/Icone'
import { type EstadoInspecaoCampo } from '../../domain/dados'

type Equipamento = (typeof equipamentosCampo)[number]

export function SelecaoEquipamentoCampo({
  equipamentoId,
  aoSelecionar,
}: {
  equipamentoId: string
  aoSelecionar: (id: string) => void
}) {
  const [busca, definirBusca] = useState('')
  const equipamentosVisiveis = equipamentosCampo.filter((item) =>
    `${item.id} ${item.nome} ${item.frente}`
      .toLocaleLowerCase('pt-BR')
      .includes(busca.toLocaleLowerCase('pt-BR')),
  )

  return (
    <div className="campo-selecao-layout">
      <section className="campo-selecao-intro" aria-labelledby="campo-titulo-selecao">
        <p className="campo-sobretitulo">
          INVENTÁRIO DE EQUIPAMENTOS{' '}
          <span>{equipamentosCampo.length} disponíveis para consulta</span>
        </p>
        <h2 id="campo-titulo-selecao">Escolha o equipamento</h2>
        <p>
          Selecione a máquina que será verificada. A disponibilidade offline indica se o modelo está
          salvo neste dispositivo.
        </p>
        <div className="campo-selecao-indicadores" aria-label="Disponibilidade dos equipamentos">
          <div className="campo-selecao-indicador">
            <strong>{equipamentosCampo.filter((item) => item.disponivel).length}</strong>
            <span>Disponível offline</span>
          </div>
          <div className="campo-selecao-indicador">
            <strong>{equipamentosCampo.length}</strong>
            <span>Equipamentos no dispositivo</span>
          </div>
        </div>
      </section>
      <section className="campo-selecao-lista" aria-label="Selecionar equipamento">
        <label className="campo-busca">
          <img src={imgSearch} alt="" />
          <input
            value={busca}
            onChange={(evento) => definirBusca(evento.target.value)}
            placeholder="Frota, patrimônio ou placa"
            aria-label="Frota, patrimônio ou placa"
          />
        </label>
        <p className="campo-rotulo">Equipamentos salvos neste dispositivo</p>
        <div className="campo-lista-equipamentos">
          {equipamentosVisiveis.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`campo-equipamento ${equipamentoId === item.id ? 'selecionado' : ''}`}
              onClick={() => aoSelecionar(item.id)}
              aria-pressed={equipamentoId === item.id}
            >
              <span className="campo-equipamento-topo">
                <strong className="identidade-frota">
                  <IconeEquipamento categoria={item.categoria} />
                  {item.id}
                </strong>
                {equipamentoId === item.id && (
                  <span>
                    <img src={imgCheck} alt="" />
                    Selecionado
                  </span>
                )}
              </span>
              <span>{item.nome}</span>
              <small>{item.frente}</small>
              <span className={`campo-disponibilidade ${item.disponivel ? 'sim' : 'nao'}`}>
                <img src={item.disponivel ? imgCheck1 : imgAlert} alt="" />
                {item.disponivel ? 'Modelo salvo no dispositivo' : 'Modelo não disponível offline'}
              </span>
            </button>
          ))}
        </div>
        {!equipamentosVisiveis.length && (
          <p className="campo-vazio">Nenhum equipamento encontrado.</p>
        )}
        <p className="campo-ajuda">
          Sem conexão: apenas equipamentos com modelo baixado podem iniciar inspeções.
        </p>
      </section>
    </div>
  )
}

export function PreparacaoInspecaoCampo({
  equipamento,
  frente,
  horimetro,
  aoAlterar,
}: {
  equipamento: Equipamento
  frente: EstadoInspecaoCampo['frente']
  horimetro: EstadoInspecaoCampo['horimetro']
  aoAlterar: (
    alteracao: Pick<EstadoInspecaoCampo, 'frente'> | Pick<EstadoInspecaoCampo, 'horimetro'>,
  ) => void
}) {
  const quantidadeItens = gruposCampo.reduce((total, grupo) => total + grupo.itens.length, 0)

  return (
    <div className="campo-preparo-layout">
      <section className="campo-cartao campo-preparo-equipamento">
        <div className="campo-preparo-cartao-topo">
          <span>Equipamento selecionado</span>
          <span className="campo-selo-selecionado">Selecionado</span>
        </div>
        <h2 className="identidade-frota">
          <IconeEquipamento categoria={equipamento.categoria} />
          {equipamento.id}
        </h2>
        <p>{equipamento.nome}</p>
        <div className="campo-preparo-detalhes">
          <div>
            <small>Checklist</small>
            <strong>Pré-uso v1.0</strong>
          </div>
          <div>
            <small>Itens e grupos</small>
            <strong>
              {quantidadeItens} itens · {gruposCampo.length} grupos
            </strong>
          </div>
          <div>
            <small>Situação operacional</small>
            <strong>Não avaliada</strong>
          </div>
        </div>
      </section>
      <section className="campo-preparo-formulario" aria-labelledby="campo-preparo-dados-titulo">
        <div className="campo-secao-cabecalho">
          <p>ANTES DE INICIAR</p>
          <h2 id="campo-preparo-dados-titulo">Dados da execução</h2>
          <span>Confira os dados que identificam esta inspeção.</span>
        </div>
        <div className="campo-dado campo-preparo-responsavel">
          <strong>Responsável</strong>
          <span>Marcos Oliveira</span>
        </div>
        <label className="campo-campo">
          <strong>Frente de trabalho</strong>
          <input value={frente} onChange={(evento) => aoAlterar({ frente: evento.target.value })} />
        </label>
        <label className="campo-campo">
          <strong>Horímetro atual (h)</strong>
          <input
            inputMode="decimal"
            value={horimetro}
            onChange={(evento) => aoAlterar({ horimetro: evento.target.value })}
          />
        </label>
      </section>
      <div className="campo-feedback">
        <strong>Modelo disponível offline</strong>
        <span>
          Respostas salvas automaticamente neste dispositivo. O envio ao servidor depende de conexão
          e de integração ativa.
        </span>
      </div>
    </div>
  )
}
