import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icone } from '../../../../../components/Icone'
import { CardResize } from '../../../../../components/layout/CardResize'
import { SecaoDados } from '../../../../../components/layout/SecaoDados'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import type { AvisoPanorama } from '../../application/consultar'
import '../styles/PanoramaTecnicos.css'

const titulos = { AGENDADA: 'Agendada', EM_EXECUCAO: 'Em execução', FINALIZADA: 'Finalizada' }
const estados = [
  { valor: 'AGENDADA', rotulo: 'Agendadas' },
  { valor: 'EM_EXECUCAO', rotulo: 'Em execução' },
  { valor: 'FINALIZADA', rotulo: 'Finalizadas' },
] as const
const filtros = [{ valor: 'todas', rotulo: 'Todas' }, ...estados]
const formatoData = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

function AtividadeTecnico({ item }: { item: AvisoPanorama }) {
  const origem = item.exemplo ? 'Exemplo' : 'Local'
  const quando = item.quando && Number.isFinite(item.quando.getTime()) ? item.quando : undefined
  return (
    <li className="home-panorama-item" data-estado={item.tipo}>
      <span className="home-panorama-icone">
        <Icone nome={item.tipo === 'AGENDADA' ? 'sino' : 'inspecoes'} tamanho={20} />
      </span>
      <div className="home-panorama-identidade">
        <strong>{item.tecnico}</strong>
        <span>
          {item.frota} · {item.frente}
        </span>
      </div>
      <div className="home-panorama-estado">
        <span className="home-panorama-situacao" data-validacao={item.validacaoPendente}>
          {item.validacaoPendente ? 'Finalizada, aguarda validação' : titulos[item.tipo]}
        </span>
        <small>
          {quando ? (
            <time dateTime={quando.toISOString()}>{formatoData.format(quando)}</time>
          ) : (
            'Horário não informado'
          )}
          {' · '}
          {origem}
        </small>
      </div>
      {item.tipo === 'AGENDADA' ? (
        <a
          className="home-panorama-link"
          href="#agenda-inspecoes"
          aria-label={`Ver agenda de ${item.frota}`}
        >
          <Icone nome="seta" tamanho={16} />
        </a>
      ) : (
        item.codigo && (
          <Link
            className="home-panorama-link"
            to={`/inspecoes?busca=${encodeURIComponent(item.codigo)}`}
            aria-label={`Consultar ${item.codigo}`}
          >
            <Icone nome="seta" tamanho={16} />
          </Link>
        )
      )}
    </li>
  )
}

export function PanoramaTecnicos({
  avisos,
  erro,
  frente,
}: {
  avisos: AvisoPanorama[]
  erro: string
  frente: string
}) {
  const [filtro, definirFiltro] = useState('todas')
  const contagens = {
    AGENDADA: avisos.filter((item) => item.tipo === 'AGENDADA').length,
    EM_EXECUCAO: avisos.filter((item) => item.tipo === 'EM_EXECUCAO').length,
    FINALIZADA: avisos.filter((item) => item.tipo === 'FINALIZADA').length,
  }
  const selecionadas = filtro === 'todas' ? avisos : avisos.filter((item) => item.tipo === filtro)
  const rotuloAgendadas = erro ? 'Indisponível' : contagens.AGENDADA
  return (
    <div id="home-acompanhamento">
      <SecaoDados
        titulo="Acompanhamento dos técnicos"
        descricao="Agendamentos e inspeções disponíveis neste dispositivo."
      >
        {erro && (
          <p className="home-aviso-fonte" role="alert">
            {erro}
          </p>
        )}
        <div className="home-panorama-grade">
          <div className="home-panorama-resumo">
            <p className="home-panorama-intro">
              <strong>{avisos.length}</strong>
              <span>{erro ? 'Atividades disponíveis' : 'Atividades conhecidas'}</span>
            </p>
            <p className="home-panorama-frente">{frente || 'Todas as frentes'}</p>
            <dl className="home-panorama-contagens">
              {estados.map(({ valor, rotulo }) => (
                <div key={valor} data-estado={valor}>
                  <dt>{rotulo}</dt>
                  <dd data-indisponivel={valor === 'AGENDADA' && !!erro}>
                    {valor === 'AGENDADA' ? rotuloAgendadas : contagens[valor]}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <section className="home-panorama-atividade" aria-labelledby="home-atividades-titulo">
            <header className="home-panorama-cabecalho">
              <h3 id="home-atividades-titulo">Atividades recentes</h3>
              {selecionadas.length > 6 && <small>6 de {selecionadas.length} atividades</small>}
            </header>
            <AbasDeslizantes
              filtro
              rotulo="Filtrar atividades dos técnicos"
              opcoes={filtros}
              valor={filtro}
              aoAlterar={definirFiltro}
              className="home-panorama-filtros"
            />
            <CardResize>
              {selecionadas.length > 0 ? (
                <ul className="home-panorama-lista">
                  {selecionadas.slice(0, 6).map((item) => (
                    <AtividadeTecnico key={item.id} item={item} />
                  ))}
                </ul>
              ) : (
                <p className="home-panorama-vazio" role="status">
                  {erro && filtro === 'AGENDADA'
                    ? 'Agendamentos indisponíveis.'
                    : 'Nenhuma atividade disponível nesta seleção.'}
                </p>
              )}
            </CardResize>
          </section>
        </div>
      </SecaoDados>
    </div>
  )
}
