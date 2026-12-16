import { RevelarCards } from '../../../../../components/feedback/EsqueletoCards'
import { CardResize } from '../../../../../components/layout/CardResize'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { Perfil } from '../../../../acessos/api/domain'
import { PainelDisponibilidade } from '../../../../manutencao/api/presentation/PainelDisponibilidade'
import { useOrdensManutencao } from '../../../../manutencao/api/presentation/useOrdensManutencao'
import { PainelNaoConformidades } from '../components/PainelNaoConformidades'
import { PainelOcorrencias } from '../components/PainelOcorrencias'
import { RegistrosInspecoes } from '../components/RegistrosInspecoes'
import type { AbaInspecoes } from '../../domain/consulta'
import { useInspecoes } from '../hooks/useInspecoes'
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
        deslizar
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

      <CardResize className="consulta-inspecoes-redimensionavel">
        {estado.erroRemocao && (
          <p className="manutencao-erro" role="alert">
            {estado.erroRemocao}
          </p>
        )}
        {estado.ultimaRemocao && (
          <div className="notice aviso-remocao-registro" role="status">
            <span>{estado.ultimaRemocao.codigo} removido desta consulta neste navegador.</span>
            <button type="button" className="button secondary" onClick={estado.desfazerRemocao}>
              Desfazer remoção
            </button>
          </div>
        )}
        {abaAtiva === 'inspecoes' && <RegistrosInspecoes estado={estado} />}

        {perfil === 'administrador' && abaAtiva === 'ultimas-ocorrencias' && (
          <PainelOcorrencias estado={estado} />
        )}

        {perfil === 'administrador' && abaAtiva === 'nao-conformidades' && (
          <PainelNaoConformidades estado={estado} />
        )}
      </CardResize>
    </main>
  )
}
