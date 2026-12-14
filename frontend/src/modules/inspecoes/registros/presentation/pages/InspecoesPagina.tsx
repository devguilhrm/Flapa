import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { AgendaEquipeCentral } from '../../../../manutencao/api/presentation/AgendaEquipeCentral'
import { RevelarCards } from '../../../../../components/feedback/EsqueletoCards'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { Perfil } from '../../../../acessos/api/domain'
import { PainelDisponibilidade } from '../../../../manutencao/api/presentation/PainelDisponibilidade'
import { useOrdensManutencao } from '../../../../manutencao/api/presentation/useOrdensManutencao'
import { PainelNaoConformidades } from '../components/PainelNaoConformidades'
import { PainelOcorrencias } from '../components/PainelOcorrencias'
import { RegistrosInspecoes } from '../components/RegistrosInspecoes'
import { useInspecoes, type AbaInspecoes } from '../hooks/useInspecoes'
import '../styles/InspecoesPagina.css'

export function PaginaInspecoes({ perfil = 'administrador' }: { perfil?: Perfil }) {
  const estado = useInspecoes()
  const {
    ordens,
    inspecoes,
    mover,
    erro,
    pronto,
    falhaLeitura,
    atualizar,
    agendar,
    remover,
    limparErro,
    feedback,
  } = useOrdensManutencao()
  const { abaAtiva, definirAbaAtiva, contagensNC, aviso, ultimasOcorrencias } = estado
  return (
    <main className="pagina-inspecoes pagina-manutencao pagina-operacional">
      {aviso && (
        <p className="notice aviso-inspecoes" role="status">
          {aviso}
        </p>
      )}
      {erro && (
        <div
          className={falhaLeitura ? 'manutencao-erro' : 'manutencao-erro t-erro-formulario'}
          role="alert"
        >
          <span>{erro}</span>
          <button type="button" onClick={falhaLeitura ? atualizar : limparErro}>
            {falhaLeitura ? 'Tentar novamente' : 'Fechar'}
          </button>
        </div>
      )}
      {!modoDemonstracao() ? (
        <AgendaEquipeCentral />
      ) : (
        <RevelarCards carregando={!pronto} formato="agenda" rotulo="Carregando agenda da equipe">
          {pronto && !falhaLeitura && (
            <PainelDisponibilidade
              ordens={ordens}
              inspecoes={inspecoes}
              mover={mover}
              agendar={agendar}
              remover={remover}
              aoAtualizar={atualizar}
              feedback={feedback}
            />
          )}
        </RevelarCards>
      )}

      <AbasDeslizantes
        className="abas-operacao"
        rotulo="Seções de inspeções"
        valor={abaAtiva}
        aoAlterar={(valor) => definirAbaAtiva(valor as AbaInspecoes)}
        opcoes={[
          {
            valor: 'inspecoes',
            rotulo: 'Inspeções',
            id: 'aba-registros',
            painel: 'painel-registros',
          },
          ...(perfil === 'administrador'
            ? [
                {
                  valor: 'nao-conformidades',
                  rotulo: (
                    <>
                      Não conformidades <span className="contagem-aba">{contagensNC.abertas}</span>
                    </>
                  ),
                  id: 'aba-nao-conformidades',
                  painel: 'painel-nao-conformidades',
                },
                {
                  valor: 'ultimas-ocorrencias',
                  rotulo: (
                    <>
                      Últimas ocorrências{' '}
                      <span className="contagem-aba">{ultimasOcorrencias.length}</span>
                    </>
                  ),
                  id: 'aba-ultimas-ocorrencias',
                  painel: 'painel-ultimas-ocorrencias',
                },
              ]
            : []),
        ]}
      />

      {abaAtiva === 'inspecoes' && <RegistrosInspecoes estado={estado} />}

      {perfil === 'administrador' && abaAtiva === 'ultimas-ocorrencias' && (
        <PainelOcorrencias estado={estado} />
      )}

      {perfil === 'administrador' && abaAtiva === 'nao-conformidades' && (
        <PainelNaoConformidades estado={estado} />
      )}
    </main>
  )
}
