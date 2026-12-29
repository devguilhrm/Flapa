import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { carregarHome } from '../../../../../app/composicao/home'
import {
  consultarConclusoes,
  consultarPanorama,
  periodoConclusoes,
} from '../../../../../app/composicao/indicadores'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { checklistService } from '../../../../../app/composicao/modelos-checklist'
import { Icone } from '../../../../../components/Icone'
import { SecaoDados } from '../../../../../components/layout/SecaoDados'
import { CardAgenda } from '../../../../inspecoes/api/presentation/CardAgenda'
import { UltimasOcorrencias } from '../../../../inspecoes/api/presentation/UltimasOcorrencias'
import {
  periodoConclusoesAtual,
  type TipoPeriodoConclusoes,
} from '../../../conclusoes/domain/periodo'
import { PainelConclusoes } from '../../../conclusoes/presentation/components/PainelConclusoes'
import { diaBrasil } from '../../../historico/domain/dados'
import { carregarInspecoesExemplo } from '../../../historico/infrastructure/inspecoes-exemplo'
import { PainelHistorico } from '../../../historico/presentation/components/PainelHistorico'
import { PanoramaTecnicos } from '../../../panorama/presentation/components/PanoramaTecnicos'
import { calcularHome } from '../../domain/calcular'
import { FiltroPeriodoHome } from '../components/FiltroPeriodoHome'
import { NumeroAnimado } from '../components/GraficosHome'
import '../styles/PaginaHome.css'

function lerDados() {
  try {
    return { dados: carregarHome(), erro: '' }
  } catch {
    return {
      dados: undefined,
      erro: 'Não foi possível consultar os dados deste dispositivo. Tente carregar novamente.',
    }
  }
}

export function PaginaHome({ nomeUsuario }: { nomeUsuario?: string }) {
  const navegar = useNavigate()
  const [estado, definirEstado] = useState(lerDados)
  const [frente, definirFrente] = useState('')
  const [dias, definirDias] = useState(7)
  const [inicioPersonalizado, definirInicio] = useState(diaBrasil(new Date()))
  const [fimPersonalizado, definirFim] = useState(diaBrasil(new Date()))
  const [prioridade, definirPrioridade] = useState('todas')
  const [periodoSelecionado, definirPeriodoConclusoes] = useState<TipoPeriodoConclusoes>(
    periodoConclusoes.carregar,
  )
  useEffect(() => {
    const atualizar = () => definirEstado(lerDados())
    window.addEventListener('storage', atualizar)
    window.addEventListener('focus', atualizar)
    return () => {
      window.removeEventListener('storage', atualizar)
      window.removeEventListener('focus', atualizar)
    }
  }, [])

  if (!estado.dados)
    return (
      <main className="pagina-home">
        <h1>Visão geral</h1>
        <p role="alert">{estado.erro}</p>
        <button className="button primary" onClick={() => definirEstado(lerDados())}>
          Carregar novamente
        </button>
      </main>
    )

  const dados = estado.dados
  const agora = new Date()
  const hoje = diaBrasil(agora)
  const dataInicio = new Date(`${hoje}T12:00:00-03:00`)
  dataInicio.setDate(dataInicio.getDate() - (dias || 7) + 1)
  const inicio = dias ? diaBrasil(dataInicio) : inicioPersonalizado
  const fim = dias ? hoje : fimPersonalizado
  const intervaloValido =
    !!inicio &&
    !!fim &&
    inicio <= fim &&
    (new Date(fim).getTime() - new Date(inicio).getTime()) / 86400000 < 3660
  const intervalo = intervaloValido ? { inicio, fim } : undefined
  const resumo = calcularHome(dados, frente, dias || 7, agora, intervalo)
  const intervaloConclusoes = periodoConclusoesAtual(periodoSelecionado, agora)
  const analiseDoGrafico = calcularHome(
    { ...dados, registros: [...dados.registros, ...carregarInspecoesExemplo(agora)] },
    frente,
    7,
    agora,
    intervaloConclusoes,
  )
  const conclusoes = consultarConclusoes(
    analiseDoGrafico.serie,
    analiseDoGrafico.registros,
    dados.ocorrencias,
    frente,
    agora,
  )
  const panorama = consultarPanorama(dados.registros, frente)
  const frentes = [
    ...new Set([
      ...dados.registros.map((item) => item.frente),
      ...dados.equipamentos.map((item) => item.frenteAtual ?? 'Sem frente'),
    ]),
  ].sort()
  const ocorrencias =
    prioridade === 'criticas'
      ? resumo.criticas
      : prioridade === 'atrasadas'
        ? resumo.atrasadas
        : resumo.prioridades
  const abrirOcorrencia = (id: string) =>
    navegar(`/inspecoes?aba=nao-conformidades&ocorrencia=${encodeURIComponent(id)}`)

  return (
    <main className="pagina-home">
      <header className="page-heading home-cabecalho">
        <div>
          {nomeUsuario && <p className="eyebrow">Olá, {nomeUsuario}!</p>}
          <h1>Visão geral</h1>
        </div>
        <Link className="button secondary" to="/inspecoes?aba=inspecoes#painel-registros">
          Ver inspeções <Icone nome="seta" tamanho={16} />
        </Link>
      </header>

      <CardAgenda
        frente={frente}
        equipamentos={dados.equipamentos}
        modelos={checklistService.listarModelos()}
        aoAplicarFrente={definirFrente}
        aoSalvarAgendamento={() => definirEstado(lerDados())}
      />

      <section className="home-desempenho" aria-label="Indicadores e gráficos">
        <header className="home-titulo-secao home-resumo-cabecalho">
          <FiltroPeriodoHome
            frente={frente}
            frentes={frentes}
            dias={dias}
            inicio={inicio}
            fim={fim}
            inicioPersonalizado={inicioPersonalizado}
            fimPersonalizado={fimPersonalizado}
            aoMudarFrente={definirFrente}
            aoMudarDias={definirDias}
            aoMudarInicio={definirInicio}
            aoMudarFim={definirFim}
          />
        </header>
        {!intervaloValido && (
          <p role="alert">
            Informe início e término válidos, em ordem, com intervalo de até 10 anos.
          </p>
        )}
        {intervaloValido && (
          <div className="home-graficos">
            <PainelConclusoes
              analise={conclusoes}
              periodo={periodoSelecionado}
              aoMudarPeriodo={definirPeriodoConclusoes}
              registros={[...dados.registros, ...carregarInspecoesExemplo(agora)]}
              ocorrencias={dados.ocorrencias}
              frente={frente}
            />
          </div>
        )}
      </section>

      <div className="home-titulo-secao">
        <h2>Pendências operacionais</h2>
      </div>
      <section className="home-indicadores" aria-label="Indicadores operacionais da frente">
        <a
          className="home-indicador tom-critico"
          href="#home-prioridades"
          onClick={() => definirPrioridade('criticas')}
        >
          <div>
            <span>Não conformidades críticas abertas</span>
            <Icone nome="aviso" />
          </div>
          <strong>
            <NumeroAnimado valor={resumo.criticas.length} />
          </strong>
          <small>
            Ocorrências sem resolução <Icone nome="seta" tamanho={16} />
          </small>
        </a>
        <a
          className="home-indicador tom-alerta"
          href="#home-prioridades"
          onClick={() => definirPrioridade('atrasadas')}
        >
          <div>
            <span>Correções com prazo vencido</span>
            <Icone nome="inspecoes" />
          </div>
          <strong>
            <NumeroAnimado valor={resumo.atrasadas.length} />
          </strong>
          <small>
            Não conformidades abertas <Icone nome="seta" tamanho={16} />
          </small>
        </a>
        <a className="home-indicador tom-azul" href="#home-acompanhamento">
          <div>
            <span>Inspeções em execução</span>
            <Icone nome="checklist" />
          </div>
          <strong>
            <NumeroAnimado valor={resumo.emAndamento.length} />
          </strong>
          <small>
            Iniciadas pelos técnicos <Icone nome="seta" tamanho={16} />
          </small>
        </a>
        <a className="home-indicador tom-teal" href="#home-envio">
          <div>
            <span>Confirmações locais sem envio</span>
            <Icone nome="campo" />
          </div>
          <strong>
            <NumeroAnimado valor={resumo.envio.length} />
          </strong>
          <small>
            Somente neste dispositivo <Icone nome="seta" tamanho={16} />
          </small>
        </a>
      </section>

      <div id="home-prioridades" className="home-prioridades">
        <div className="home-filtros-prioridade" role="group" aria-label="Filtrar prioridades">
          {[
            ['todas', 'Todas as pendências'],
            ['criticas', 'Críticas'],
            ['atrasadas', 'Atrasadas'],
          ].map(([valor, rotulo]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={prioridade === valor}
              onClick={() => definirPrioridade(valor)}
            >
              {rotulo}
            </button>
          ))}
        </div>
        <UltimasOcorrencias
          titulo="Ocorrências prioritárias"
          itens={ocorrencias}
          acaoCabecalho={
            modoDemonstracao() ? undefined : (
              <Link className="link-secao" to="/inspecoes?aba=ultimas-ocorrencias">
                Agendar por ocorrência <Icone nome="seta" tamanho={16} />
              </Link>
            )
          }
          aoAbrir={abrirOcorrencia}
          aoVerTodas={() =>
            navegar(
              `/inspecoes?${new URLSearchParams({ aba: 'nao-conformidades', ...(frente ? { frente } : {}) })}`,
            )
          }
          equipamentos={dados.equipamentos}
          modelos={checklistService.listarModelos()}
          aoSalvarAgendamento={() => definirEstado(lerDados())}
        />
      </div>

      <PanoramaTecnicos avisos={panorama.avisos} erro={panorama.erro} frente={frente} />
      {intervaloValido && <PainelHistorico inicio={inicio} fim={fim} frente={frente} />}
      <div id="home-envio">
        <SecaoDados titulo="Registros no dispositivo">
          <div className="home-envio" data-pendente={resumo.envio.length > 0}>
            <span className="home-envio-icone">
              <Icone nome="campo" tamanho={22} />
            </span>
            <div className="home-envio-texto">
              <p className="home-envio-estado">
                {resumo.envio.length
                  ? `${resumo.envio.length} ${resumo.envio.length === 1 ? 'confirmação aguardando envio' : 'confirmações aguardando envio'}`
                  : 'Nenhuma confirmação aguardando envio'}
              </p>
              <p>
                Os registros ficam neste dispositivo. O envio e a consulta de conflitos no servidor
                estão indisponíveis.
              </p>
            </div>
            {resumo.envio.length > 0 && (
              <Link className="button secondary" to="/inspecao-campo">
                Consultar confirmação <Icone nome="seta" tamanho={16} />
              </Link>
            )}
          </div>
        </SecaoDados>
      </div>
    </main>
  )
}
