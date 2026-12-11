import { Icone } from '../../../../../components/Icone'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type {
  CriticidadeNaoConformidade,
  SituacaoNaoConformidade,
  useInspecoes,
} from '../hooks/useInspecoes'
import { rotulosCriticidade } from '../hooks/useInspecoes'
import { FiltroPeriodoOcorrencias } from './FiltroPeriodoOcorrencias'
import { filtrosNaoConformidade } from './opcoes'
import { UltimasOcorrencias } from './UltimasOcorrencias'

export function PainelOcorrencias({ estado }: { estado: ReturnType<typeof useInspecoes> }) {
  const {
    definirAbaAtiva,
    definirTermoNaoConformidade,
    definirFiltroNaoConformidade,
    definirIdExpandido,
    ultimasOcorrencias,
    termoOcorrencia,
    definirTermoOcorrencia,
    situacaoOcorrencia,
    definirSituacaoOcorrencia,
    equipamentoOcorrencia,
    definirEquipamentoOcorrencia,
    criticidadeOcorrencia,
    definirCriticidadeOcorrencia,
    dataInicioOcorrencia,
    definirDataInicioOcorrencia,
    dataFimOcorrencia,
    definirDataFimOcorrencia,
    opcoesEquipamentosOcorrencias,
    temFiltrosOcorrenciasAtivos,
    limparFiltrosOcorrencias,
  } = estado
  return (
    <section
      id="painel-ultimas-ocorrencias"
      className="painel-aba-inspecoes"
      role="tabpanel"
      aria-labelledby="aba-ultimas-ocorrencias"
    >
      <UltimasOcorrencias
        itens={ultimasOcorrencias}
        limite={0}
        ocultarVerTodas
        acaoCabecalho={
          <label className="busca-inspecoes busca-cabecalho-ocorrencias">
            <Icone nome="busca" tamanho={19} />
            <input
              type="search"
              value={termoOcorrencia}
              onChange={(evento) => definirTermoOcorrencia(evento.target.value)}
              placeholder="Buscar frota, equipamento, defeito..."
              aria-label="Buscar ocorrências"
            />
          </label>
        }
        filtros={
          <div
            className="filtros-ocorrencias-bloco"
            role="region"
            aria-label="Filtros de ocorrências"
          >
            <AbasDeslizantes
              filtro
              className="filtros-operacao"
              rotulo="Filtrar ocorrências por situação"
              valor={situacaoOcorrencia}
              aoAlterar={(valor) =>
                definirSituacaoOcorrencia(valor as 'TODAS' | SituacaoNaoConformidade)
              }
              opcoes={filtrosNaoConformidade.map((item) => ({
                valor: item.valor,
                rotulo: item.rotulo,
              }))}
            />

            <div className="filtros-ocorrencias-grade">
              <label className="campo-filtro-ocorrencia">
                <span>Equipamento / Frota</span>
                <select
                  value={equipamentoOcorrencia}
                  onChange={(evento) => definirEquipamentoOcorrencia(evento.target.value)}
                  aria-label="Filtrar por equipamento ou frota"
                >
                  <option value="TODOS">Todos os equipamentos</option>
                  {opcoesEquipamentosOcorrencias.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.frota} · {eq.equipamento}
                    </option>
                  ))}
                </select>
              </label>

              <label className="campo-filtro-ocorrencia">
                <span>Criticidade</span>
                <select
                  value={criticidadeOcorrencia}
                  onChange={(evento) =>
                    definirCriticidadeOcorrencia(
                      evento.target.value as 'TODAS' | CriticidadeNaoConformidade,
                    )
                  }
                  aria-label="Filtrar por criticidade"
                >
                  <option value="TODAS">Todas as criticidades</option>
                  {Object.entries(rotulosCriticidade).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </select>
              </label>

              <div className="campo-filtro-ocorrencia">
                <span>Período</span>
                <FiltroPeriodoOcorrencias
                  inicio={dataInicioOcorrencia}
                  fim={dataFimOcorrencia}
                  aoAlterarPeriodo={(novoInicio, novoFim) => {
                    definirDataInicioOcorrencia(novoInicio)
                    definirDataFimOcorrencia(novoFim)
                  }}
                />
              </div>
            </div>

            <div className="rodape-filtros-ocorrencias">
              <span className="contagem-resultados-ocorrencias" role="status">
                {ultimasOcorrencias.length}{' '}
                {ultimasOcorrencias.length === 1
                  ? 'ocorrência encontrada'
                  : 'ocorrências encontradas'}
              </span>
              {temFiltrosOcorrenciasAtivos && (
                <button
                  type="button"
                  className="botao-limpar-filtros"
                  onClick={limparFiltrosOcorrencias}
                >
                  Limpar filtros
                </button>
              )}
            </div>
          </div>
        }
        aoVerTodas={() => {
          definirFiltroNaoConformidade('TODAS')
          definirTermoNaoConformidade('')
          definirAbaAtiva('nao-conformidades')
        }}
        aoAbrir={(id) => {
          definirFiltroNaoConformidade('TODAS')
          definirTermoNaoConformidade('')
          definirIdExpandido(id)
          definirAbaAtiva('nao-conformidades')
        }}
      />
    </section>
  )
}
