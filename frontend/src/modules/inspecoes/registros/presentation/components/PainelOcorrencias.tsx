import { Icone } from '../../../../../components/Icone'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { SituacaoNaoConformidade } from '../../../ocorrencias/domain/dados'
import type { useInspecoes } from '../hooks/useInspecoes'
import { useRolagemFiltros } from '../hooks/useRolagemFiltros'
import { ResumoNaoConformidades } from './ResumoNaoConformidades'
import { FiltrosConsulta } from './FiltrosConsulta'
import { filtrosNaoConformidade } from './opcoes'
import { UltimasOcorrencias } from './UltimasOcorrencias'

export function PainelOcorrencias({ estado }: { estado: ReturnType<typeof useInspecoes> }) {
  const {
    definirAbaAtiva,
    definirTermoNaoConformidade,
    definirFiltroNaoConformidade,
    definirIdExpandido,
    ultimasOcorrencias,
    contagensNC,
    termoOcorrencia,
    definirTermoOcorrencia,
    situacaoOcorrencia,
    definirSituacaoOcorrencia,
    filtrosOcorrencias: criterios,
    definirFiltrosOcorrencias,
    opcoesEquipamentosOcorrencias,
    temFiltrosOcorrenciasAtivos,
    limparFiltrosOcorrencias,
  } = estado
  const painel = useRolagemFiltros(JSON.stringify([termoOcorrencia, situacaoOcorrencia, criterios]))
  return (
    <section
      id="painel-ultimas-ocorrencias"
      ref={painel}
      className="painel-aba-inspecoes"
      role="tabpanel"
      aria-labelledby="aba-ultimas-ocorrencias"
    >
      <UltimasOcorrencias
        itens={ultimasOcorrencias}
        limite={0}
        ocultarVerTodas
        icones
        compacto
        filtros={
          <>
            <ResumoNaoConformidades {...contagensNC} />
            <div className="controles-consulta-inspecoes">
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
            </div>
            <div
              className="filtros-ocorrencias-bloco"
              role="region"
              aria-label="Filtros de ocorrências"
            >
              <AbasDeslizantes
                deslizar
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

              <FiltrosConsulta
                filtros={criterios}
                equipamentos={opcoesEquipamentosOcorrencias}
                aoAlterar={definirFiltrosOcorrencias}
              />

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
          </>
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
