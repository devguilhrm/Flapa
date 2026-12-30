import { InspecaoAvulsaPagina } from './InspecaoAvulsaPagina'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { modoDemonstracao } from '../../../../../app/composicao/sessao'
import { InspecaoProgramadaPagina } from '../../../agenda/presentation/pages/InspecaoProgramadaPagina'
import {
  equipamentosCampo,
  gruposCampo,
  inspecaoCampo,
  consultarRegistroCampoPorId,
  edicaoAnexosCampo,
  prepararArquivoCampo,
  consultarPendenciasCampo as pendenciasCampo,
} from '../../../../../app/composicao/campo'
import imgBack from '../../../../../assets/inspecao-campo/imgBack.svg'
import { IconeEquipamento } from '../../../../../components/Icone'
import {
  type CondicaoCampo,
  type EstadoInspecaoCampo,
  type EtapaInspecao,
  type ItemCampo,
} from '../../domain/dados'
import { BotaoCampo } from '../components/BotaoCampo'
import { AnexosCampo } from '../components/AnexosCampo'
import type { AnexoCampo } from '../../domain/anexos'
import { ChecklistCampo } from '../components/ChecklistCampo'
import { ConclusaoCampo, OcorrenciaCampo, RevisaoCampo } from '../components/EtapasFinaisCampo'
import { PreparacaoInspecaoCampo, SelecaoEquipamentoCampo } from '../components/EtapasIniciaisCampo'
import '../styles/PaginaInspecaoCampo.css'
import '../styles/EtapasInspecaoCampo.css'
import '../styles/ChecklistInspecaoCampo.css'
import '../styles/ConclusaoCampo.css'

type EtapaEmAndamento = Exclude<EtapaInspecao, 'conclusao'>

const titulos: Record<EtapaEmAndamento, string> = {
  selecao: 'Selecionar equipamento',
  preparo: 'Preparar inspeção',
  checklist: 'Preencher checklist',
  ocorrencia: 'Registrar ocorrência',
  revisao: 'Revisar e confirmar',
}
const etapas: { id: EtapaInspecao; titulo: string }[] = [
  { id: 'selecao', titulo: 'Equipamento' },
  { id: 'preparo', titulo: 'Preparação' },
  { id: 'checklist', titulo: 'Checklist' },
  { id: 'revisao', titulo: 'Revisão' },
  { id: 'conclusao', titulo: 'Conclusão' },
]
const subtitulos: Record<EtapaEmAndamento, string> = {
  selecao: 'Equipamentos disponíveis',
  preparo: 'Dados da inspeção',
  checklist: 'Respostas salvas neste dispositivo',
  ocorrencia: 'Detalhes do item',
  revisao: 'Confira os registros antes de confirmar',
}
function numero(numeroItem: number) {
  return String(numeroItem).padStart(2, '0')
}

export function PaginaInspecaoCampo() {
  const [parametros] = useSearchParams()
  if (modoDemonstracao()) {
    const id = parametros.get('inspecaoId')
    const registro = id ? consultarRegistroCampoPorId(id) : undefined
    if (id && !registro) {
      return (
        <main>
          <h1>Inspeção não encontrada neste dispositivo</h1>
          <Link to="/inspecao-campo">Voltar à inspeção atual</Link>
        </main>
      )
    }
    return (
      <InspecaoCampoDemonstrativa
        key={id ?? 'atual'}
        inicial={registro}
        somenteLeitura={Boolean(registro && registro.id !== inspecaoCampo.carregar().id)}
      />
    )
  }
  return parametros.has('programacaoId') ? <InspecaoProgramadaPagina /> : <InspecaoAvulsaPagina />
}

function InspecaoCampoDemonstrativa({
  inicial,
  somenteLeitura = false,
}: {
  inicial?: EstadoInspecaoCampo
  somenteLeitura?: boolean
}) {
  const navegar = useNavigate()
  const [estado, definirEstado] = useState<EstadoInspecaoCampo>(
    () => inicial ?? inspecaoCampo.carregar(),
  )
  const [erroPersistencia, definirErroPersistencia] = useState('')
  const [concordou, definirConcordou] = useState(false)
  const [mostrarQr, definirMostrarQr] = useState(false)
  const [mostrarResumo, definirMostrarResumo] = useState(false)
  const [informacaoItem, definirInformacaoItem] = useState<ItemCampo | null>(null)
  const [descricaoEmEdicao, definirDescricaoEmEdicao] = useState('')
  const [anexosEmEdicao, definirAnexosEmEdicao] = useState<AnexoCampo[]>([])
  const anexosSelecionados = useRef<AnexoCampo[]>([])
  const [anexosOcupados, definirAnexosOcupados] = useState(false)
  const [erroAnexos, definirErroAnexos] = useState('')
  const conteudoRef = useRef<HTMLElement>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const dialogoAberto = mostrarQr || mostrarResumo || informacaoItem !== null

  useEffect(() => {
    if (somenteLeitura) return
    try {
      inspecaoCampo.salvar(estado)
      definirErroPersistencia('')
    } catch {
      definirErroPersistencia('Não foi possível salvar a inspeção neste dispositivo.')
    }
  }, [estado, somenteLeitura])
  useEffect(() => {
    if (conteudoRef.current) conteudoRef.current.scrollTop = 0
    tituloRef.current?.focus()
  }, [estado.etapa])
  useEffect(() => {
    if (!dialogoAberto) return
    const focoAnterior = document.activeElement as HTMLElement | null
    document.querySelector<HTMLElement>('.campo-modal button')?.focus()
    const fecharComEscape = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return
      definirMostrarQr(false)
      definirMostrarResumo(false)
      definirInformacaoItem(null)
    }
    document.addEventListener('keydown', fecharComEscape)
    return () => {
      document.removeEventListener('keydown', fecharComEscape)
      focoAnterior?.focus()
    }
  }, [dialogoAberto])

  const equipamento =
    equipamentosCampo.find((item) => item.id === estado.equipamentoId) ?? equipamentosCampo[0]
  const itens = gruposCampo.flatMap((grupo) => grupo.itens)
  const respondidos = itens.filter((item) => estado.respostas[item.numero]).length
  const pendencias = pendenciasCampo(estado)
  const contagem = (condicao: CondicaoCampo) =>
    itens.filter((item) => estado.respostas[item.numero] === condicao).length
  const ocorrencias = itens.filter((item) => estado.respostas[item.numero] === 'nao-conforme')
  const itemOcorrencia = itens.find((item) => item.numero === estado.itemOcorrencia) ?? itens[2]
  const dataConfirmacao = estado.confirmadoEm
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(
        new Date(estado.confirmadoEm),
      )
    : ''
  const etapaPrincipal = estado.etapa === 'ocorrencia' ? 'checklist' : estado.etapa
  const indiceEtapa = etapas.findIndex((etapa) => etapa.id === etapaPrincipal)

  function alterar(alteracao: Partial<EstadoInspecaoCampo>) {
    definirEstado((atual) => ({ ...atual, ...alteracao }))
  }
  function mudarEtapa(etapa: EtapaInspecao) {
    alterar({ etapa })
  }
  function iniciarNova() {
    try {
      const nova = inspecaoCampo.nova()
      definirEstado(nova)
      definirConcordou(false)
      definirErroPersistencia('')
      navegar('/inspecao-campo', { replace: true })
    } catch {
      definirErroPersistencia('Não foi possível iniciar outra inspeção. A anterior foi preservada.')
    }
  }
  function abrirOcorrencia(item: ItemCampo) {
    anexosSelecionados.current = []
    definirErroAnexos('')
    definirDescricaoEmEdicao(estado.ocorrencias[item.numero]?.descricao ?? '')
    definirAnexosEmEdicao(estado.ocorrencias[item.numero]?.anexos ?? [])
    alterar({ itemOcorrencia: item.numero, etapa: 'ocorrencia' })
  }
  function mudarResposta(item: ItemCampo, condicao: CondicaoCampo) {
    definirEstado((atual) => ({
      ...atual,
      respostas: { ...atual.respostas, [item.numero]: condicao },
    }))
  }
  async function salvarOcorrencia() {
    if (!descricaoEmEdicao.trim() || anexosOcupados) return
    definirAnexosOcupados(true)
    try {
      const resultado = await edicaoAnexosCampo.salvar(estado, descricaoEmEdicao, anexosEmEdicao, anexosSelecionados.current)
      anexosSelecionados.current = []
      definirEstado(resultado.estado)
      definirErroAnexos(resultado.aviso)
    } catch (falha) {
      definirErroAnexos(falha instanceof Error ? falha.message : 'Não foi possível salvar a ocorrência.')
    } finally { definirAnexosOcupados(false) }
  }
  async function anexar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(evento.target.files ?? []).map(prepararArquivoCampo)
    evento.target.value = ''
    definirAnexosOcupados(true)
    definirErroAnexos('')
    try {
      const novos = await edicaoAnexosCampo.adicionar(arquivos)
      anexosSelecionados.current.push(...novos)
      definirAnexosEmEdicao((atuais) => [...atuais, ...novos])
    } catch (falha) { definirErroAnexos(falha instanceof Error ? falha.message : 'Não foi possível adicionar o arquivo.') }
    finally { definirAnexosOcupados(false) }
  }
  async function descartarOcorrencia() {
    definirAnexosOcupados(true)
    try {
      await edicaoAnexosCampo.descartar(anexosSelecionados.current, estado.ocorrencias[estado.itemOcorrencia]?.anexos ?? [])
      anexosSelecionados.current = []
      definirErroAnexos('')
      mudarEtapa('checklist')
    } catch { definirErroAnexos('Não foi possível descartar os arquivos selecionados. Tente novamente.') }
    finally { definirAnexosOcupados(false) }
  }

  function voltar() {
    if (estado.etapa === 'preparo') mudarEtapa('selecao')
    else if (estado.etapa === 'checklist') mudarEtapa('preparo')
    else if (estado.etapa === 'ocorrencia') void descartarOcorrencia()
    else if (estado.etapa === 'revisao') mudarEtapa('checklist')
  }

  return (
    <div className="inspecao-campo-pagina">
      {erroPersistencia && (
        <p className="notice" role="alert">
          {erroPersistencia}
        </p>
      )}
      {erroAnexos && <p className="notice" role="alert">{erroAnexos}</p>}
      {estado.etapa !== 'conclusao' && (
        <nav className="campo-etapas-desktop" aria-label="Etapas da inspeção" inert={dialogoAberto}>
          <ol>
            {etapas.map((etapa, indice) => (
              <li
                key={etapa.id}
                aria-current={etapaPrincipal === etapa.id ? 'step' : undefined}
                data-concluida={indice < indiceEtapa}
              >
                <span>{String(indice + 1).padStart(2, '0')}</span>
                {etapa.titulo}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="inspecao-campo" data-etapa={estado.etapa} inert={dialogoAberto}>
        {estado.etapa !== 'conclusao' && (
          <header className="campo-cabecalho">
            <div className="campo-status">
              <strong>INSPEÇÃO DE CAMPO</strong>
              <span>
                Etapa {numero(indiceEtapa + 1)} de {numero(etapas.length)} · Neste dispositivo
              </span>
            </div>
            <div className="campo-navegacao">
              {estado.etapa !== 'selecao' && (
                <button className="campo-voltar" type="button" disabled={anexosOcupados} onClick={voltar} aria-label="Voltar">
                  <img src={imgBack} alt="" />
                </button>
              )}
              <h1 ref={tituloRef} tabIndex={-1}>
                {titulos[estado.etapa]}
              </h1>
            </div>
            <p>
              {estado.etapa === 'ocorrencia'
                ? `Item ${numero(itemOcorrencia.numero)}`
                : subtitulos[estado.etapa]}
            </p>
          </header>
        )}

        <main className="campo-conteudo" ref={conteudoRef}>
          {estado.etapa === 'selecao' && (
            <SelecaoEquipamentoCampo
              equipamentoId={estado.equipamentoId}
              aoSelecionar={(equipamentoId) => alterar({ equipamentoId })}
            />
          )}

          {estado.etapa === 'preparo' && (
            <PreparacaoInspecaoCampo
              equipamento={equipamento}
              frente={estado.frente}
              horimetro={estado.horimetro}
              aoAlterar={alterar}
            />
          )}

          {estado.etapa === 'checklist' && (
            <ChecklistCampo
              estado={estado}
              aoResponder={mudarResposta}
              aoRegistrarOcorrencia={abrirOcorrencia}
              aoInformarItem={definirInformacaoItem}
            />
          )}

          {estado.etapa === 'ocorrencia' && (
            <OcorrenciaCampo
              equipamento={equipamento}
              item={itemOcorrencia}
              descricao={descricaoEmEdicao}
              anexos={anexosEmEdicao}
              aoDescrever={definirDescricaoEmEdicao}
              aoAnexar={anexar}
              aoRemover={(indice) => definirAnexosEmEdicao((atuais) => atuais.filter((_, atual) => atual !== indice))}
              ocupado={anexosOcupados}
            />
          )}

          {estado.etapa === 'revisao' && (
            <RevisaoCampo
              equipamento={equipamento}
              estado={estado}
              pendencias={pendencias}
              ocorrencias={ocorrencias}
              contagem={contagem}
              aoRevisar={() => mudarEtapa('checklist')}
              aoIrAoItem={abrirOcorrencia}
            />
          )}

          {estado.etapa === 'conclusao' && (
            <>
              {somenteLeitura && <p role="status">Inspeção anterior · somente leitura</p>}
              <ConclusaoCampo
                codigo={estado.codigo ?? 'INS-0042'}
                equipamento={equipamento}
                dataConfirmacao={dataConfirmacao}
                respondidos={respondidos}
                ocorrencias={ocorrencias.length}
                totalAnexos={ocorrencias.reduce(
                  (soma, item) => soma + (estado.ocorrencias[item.numero]?.anexos.length ?? 0),
                  0,
                )}
              />
            </>
          )}
        </main>

        <footer className="campo-acoes">
          {estado.etapa === 'selecao' && (
            <>
              <BotaoCampo disabled={!equipamento.disponivel} onClick={() => mudarEtapa('preparo')}>
                Selecionar {equipamento.id}
              </BotaoCampo>
              <BotaoCampo secundario onClick={() => definirMostrarQr(true)}>
                Ler QR Code
              </BotaoCampo>
              <Link className="campo-botao secundario" to="/inspecoes">Histórico de inspeções</Link>
            </>
          )}
          {estado.etapa === 'preparo' && (
            <>
              <BotaoCampo
                disabled={!estado.frente.trim() || !estado.horimetro.trim()}
                onClick={() =>
                  alterar({
                    etapa: 'checklist',
                    iniciadaEm: estado.iniciadaEm ?? new Date().toISOString(),
                  })
                }
              >
                Iniciar inspeção
              </BotaoCampo>
              <BotaoCampo secundario onClick={() => mudarEtapa('selecao')}>
                Trocar equipamento
              </BotaoCampo>
            </>
          )}
          {estado.etapa === 'checklist' && (
            <>
              <BotaoCampo onClick={() => mudarEtapa('revisao')}>Revisar inspeção</BotaoCampo>
              <BotaoCampo secundario onClick={() => navegar('/inspecoes')}>
                Salvar e sair
              </BotaoCampo>
            </>
          )}
          {estado.etapa === 'ocorrencia' && (
            <>
              <BotaoCampo disabled={!descricaoEmEdicao.trim() || anexosOcupados} onClick={() => void salvarOcorrencia()}>
                Salvar ocorrência
              </BotaoCampo>
              <BotaoCampo secundario disabled={anexosOcupados} onClick={() => void descartarOcorrencia()}>
                Voltar sem alterar
              </BotaoCampo>
            </>
          )}
          {estado.etapa === 'revisao' && (
            <>
              <label className="campo-concordancia">
                <input
                  type="checkbox"
                  checked={concordou}
                  onChange={(evento) => definirConcordou(evento.target.checked)}
                />
                Revisei e confirmo os registros da revisão 1.
              </label>
              <BotaoCampo
                disabled={!!pendencias.length || !concordou}
                onClick={() => {
                  alterar({ etapa: 'conclusao', confirmadoEm: new Date().toISOString() })
                  definirConcordou(false)
                }}
              >
                Confirmar inspeção
              </BotaoCampo>
              <BotaoCampo secundario onClick={() => mudarEtapa('checklist')}>
                Voltar ao checklist
              </BotaoCampo>
            </>
          )}
          {estado.etapa === 'conclusao' && (
            <>
              {somenteLeitura ? (
                <Link className="campo-botao primario" to="/inspecao-campo">
                  Voltar à inspeção atual
                </Link>
              ) : (
                <BotaoCampo onClick={iniciarNova}>Nova inspeção</BotaoCampo>
              )}
              <BotaoCampo secundario onClick={() => definirMostrarResumo(true)}>
                Consultar resumo
              </BotaoCampo>
              <Link className="campo-botao secundario" to="/inspecoes">
                Histórico de inspeções
              </Link>
            </>
          )}
        </footer>
      </div>

      {mostrarQr && (
        <div
          className="campo-modal-fundo"
          role="presentation"
          onClick={() => definirMostrarQr(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="campo-qr-titulo"
            className="campo-modal"
            onClick={(evento) => evento.stopPropagation()}
          >
            <h2 id="campo-qr-titulo">Leitura de QR Code</h2>
            <p>A câmera está indisponível. Use a busca por frota, patrimônio ou placa.</p>
            <BotaoCampo onClick={() => definirMostrarQr(false)}>Buscar equipamento</BotaoCampo>
          </section>
        </div>
      )}
      {mostrarResumo && (
        <div
          className="campo-modal-fundo"
          role="presentation"
          onClick={() => definirMostrarResumo(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="campo-resumo-titulo"
            className="campo-modal"
            onClick={(evento) => evento.stopPropagation()}
          >
            <h2 id="campo-resumo-titulo">Resumo local</h2>
            <strong>{estado.codigo ?? 'INS-0042'} Revisão 1</strong>
            <p className="identidade-frota">
              <IconeEquipamento categoria={equipamento.categoria} />
              {equipamento.id} {equipamento.nome}
            </p>
            <p>
              Marcos Oliveira {estado.frente}
              <br />
              Horímetro: {estado.horimetro} h
            </p>
            <small>{dataConfirmacao} Hora do dispositivo</small>
            <p>
              <strong>
                {contagem('conforme')} conformes, {contagem('nao-conforme')} não conformes,{' '}
                {contagem('na')} N/A
              </strong>
            </p>
            {ocorrencias.map((item) => (
              <section key={item.numero}>
              <p>
                Ocorrência {item.titulo}
                <br />
                {estado.ocorrencias[item.numero]?.descricao}
              </p>
              <AnexosCampo anexos={estado.ocorrencias[item.numero]?.anexos ?? []} />
              </section>
            ))}
            <p className="campo-espera">Pendente de envio</p>
            <small>
              Confirmação eletrônica local, sem certificado digital. Recebimento e verificação
              pendentes.
            </small>
            <p>
              <strong>Somente leitura. Alterações exigem uma nova revisão.</strong>
            </p>
            <BotaoCampo onClick={() => definirMostrarResumo(false)}>Fechar resumo</BotaoCampo>
          </section>
        </div>
      )}
      {informacaoItem && (
        <div
          className="campo-modal-fundo"
          role="presentation"
          onClick={() => definirInformacaoItem(null)}
        >
          <section
            className="campo-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="campo-informacao-titulo"
            onClick={(evento) => evento.stopPropagation()}
          >
            <h2 id="campo-informacao-titulo">{informacaoItem.titulo}</h2>
            <p>{informacaoItem.instrucao}</p>
            <small>Siga os critérios técnicos aprovados pela organização responsável.</small>
            <BotaoCampo onClick={() => definirInformacaoItem(null)}>Fechar orientação</BotaoCampo>
          </section>
        </div>
      )}
    </div>
  )
}
