import { PainelNaoConformidades } from '../PainelNaoConformidades'
import { PainelOcorrencias } from '../PainelOcorrencias'
import { RegistrosInspecoes } from '../RegistrosInspecoes'
import { AbasDeslizantes } from '../../../../components/navigation/AbasDeslizantes'
import { RevelarCards } from '../../../../components/feedback/EsqueletoCards'
import type { Perfil } from '../../../../modules/acessos/sessao/domain/sessao'
import { PainelDisponibilidade } from '../../../../modules/manutencao/planejamento/presentation/components/PainelDisponibilidade'
import { useOrdensManutencao } from '../../../../modules/manutencao/planejamento/presentation/hooks/useOrdensManutencao'
import '../../../../modules/manutencao/planejamento/presentation/styles/ManutencaoPagina.css'
import { useInspecoes, type AbaInspecoes } from '../lógica/useInspecoes'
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
