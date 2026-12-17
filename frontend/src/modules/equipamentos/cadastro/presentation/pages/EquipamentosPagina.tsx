import { AdministracaoOperacional } from '../../../../acessos/api/presentation/AdministracaoOperacional'
import { UltimasLeiturasEquipamento } from '../../../../checklists/api/presentation/UltimasLeiturasEquipamento'
import { HistoricoCadastroEquipamento } from '../components/HistoricoCadastroEquipamento'
import { AcoesCadastroEquipamento } from '../components/AcoesCadastroEquipamento'
import { DeclararEstadoEquipamento } from '../components/DeclararEstadoEquipamento'
import { CadastrosReferenciasFrota } from '../components/CadastrosReferenciasFrota'
import { useRef, useState } from 'react'
import { Icone } from '../../../../../components/Icone'
import { IconePopup } from '../../../../../components/feedback/IconePopup'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import { CalendarioFrota } from '../../../historico/presentation/components/CalendarioFrota'
import {
  contarFiltros,
  type FiltrosEquipamentos as CriteriosEquipamentos,
} from '../../domain/filtros'
import { DetalheEquipamento } from '../components/DetalheEquipamento'
import { FormularioEquipamento } from '../components/FormularioEquipamento'
import { ListaEquipamentos } from '../components/ListaEquipamentos'
import { ResumoEquipamentos } from '../components/ResumoEquipamentos'
import { FiltrosEquipamentos } from '../components/filtros/FiltrosEquipamentos'
import { resumirFiltros } from '../components/filtros/camposFiltros'
import { useEquipamentos } from '../hooks/useEquipamentos'
import '../styles/equipamentos-base.css'
import '../styles/equipamentos-resumo.css'
import '../styles/equipamentos-lista.css'
import '../styles/equipamentos-detalhe.css'
import '../styles/equipamentos-formulario.css'
import '../styles/equipamentos-responsivo.css'

export function PaginaEquipamentos() {
  const {
    demonstracao,
    atualizarCatalogos,
    referencias,
    carregando,
    salvando,
    alterarCadastro,
    declararEstado,
    erroAlteracao,
    equipamentos,
    busca,
    definirBusca,
    filtros,
    visiveis,
    selecionado,
    idSelecionado,
    definirIdSelecionado,
    totalAtivos,
    totalCadastrados,
    consultandoFiltros,
    erroFiltros,
    repetirFiltros,
    formularioAberto,
    equipamentoEmEdicao,
    rascunho,
    erroFormulario,
    conflitoEdicao,
    reaplicarEdicao,
    usarCadastroCentral,
    aviso,
    abrirFormulario,
    atualizarRascunho,
    salvarFormulario,
    fecharFormulario,
    fecharAviso,
    erroConsulta,
    recarregar,
    filtrosAberto,
    abrirFiltros,
    fecharFiltros,
    aplicarFiltros,
    limparFiltros,
  } = useEquipamentos()
  const consulta = useRef<HTMLDivElement>(null)
  const novaFrota = useRef<HTMLButtonElement>(null)
  const [visao, definirVisao] = useState('frota')

  const quantidadeFiltros = contarFiltros(filtros)
  const resumoFiltros = resumirFiltros(filtros, demonstracao ? undefined : referencias)

  function removerFiltro(campo: keyof CriteriosEquipamentos | 'periodo') {
    if (campo === 'periodo') aplicarFiltros({ ...filtros, inicio: '', fim: '' })
    else if (campo === 'situacao') aplicarFiltros({ ...filtros, situacao: 'todos' })
    else aplicarFiltros({ ...filtros, [campo]: '' })
  }

  function fecharDetalhe() {
    const acionador = Array.from(
      consulta.current?.querySelectorAll<HTMLButtonElement>('[data-equipamento]') ?? [],
    ).find((botao) => botao.dataset.equipamento === idSelecionado)
    definirIdSelecionado(undefined)
    const destino = acionador ?? novaFrota.current
    destino?.focus()
  }

  return (
    <main className="pagina-equipamentos">
      <header className="equip-cabecalho">
        <div>
          <p className="equip-sobretitulo">Gestão da frota</p>
          <h1>Equipamentos</h1>
          <p className="equip-descricao">
            Encontre uma frota, consulte os detalhes e mantenha os cadastros em dia.
          </p>
        </div>
        <button
          ref={novaFrota}
          className="equip-botao equip-botao-primario"
          type="button"
          onClick={() => abrirFormulario(null)}
        >
          <IconePopup nome="mais" aberto={formularioAberto} /> Novo equipamento
        </button>
      </header>

      {!demonstracao && !carregando && (
        <>
          <AdministracaoOperacional aoSalvar={() => void atualizarCatalogos()} />
          <CadastrosReferenciasFrota referencias={referencias} aoSalvar={recarregar} />
        </>
      )}
      {erroAlteracao && <p role="alert">{erroAlteracao}</p>}
      {aviso && (
        <div className="equip-feedback" role="status">
          <span className="equip-feedback-icone" aria-hidden="true">
            ✓
          </span>
          <p>
            <strong>{aviso}</strong>
            <span>{demonstracao ? 'Salvo neste dispositivo.' : 'Dados confirmados pela API.'}</span>
          </p>
          <button
            className="equip-botao-icone"
            type="button"
            onClick={fecharAviso}
            aria-label="Fechar aviso"
          >
            ×
          </button>
        </div>
      )}

      {carregando ? (
        <p role="status">Consultando a frota no servidor…</p>
      ) : erroConsulta ? (
        <section className="equip-vazio" role="alert">
          <Icone nome="aviso" tamanho={28} />
          <h2>Não foi possível carregar a frota</h2>
          <p>{erroConsulta}</p>
          <button className="equip-botao equip-botao-primario" onClick={recarregar}>
            Carregar novamente
          </button>
        </section>
      ) : (
        <>
          <div className="equip-consulta" ref={consulta}>
            <section className="equip-filtros" aria-label="Filtros de equipamentos">
              <div className="equip-consulta-titulo">
                <h2>Consulte sua frota</h2>
                <p>Busque um equipamento ou combine os filtros para refinar a consulta.</p>
              </div>
              <ResumoEquipamentos cadastrados={totalCadastrados} ativos={totalAtivos} />
              <div className="equip-filtros-controles">
                <label className="equip-busca">
                  <Icone nome="busca" tamanho={19} />
                  <input
                    type="search"
                    value={busca}
                    onChange={(evento) => {
                      definirBusca(evento.target.value)
                      definirIdSelecionado(undefined)
                    }}
                    placeholder="Frota, placa, patrimônio ou modelo"
                    aria-label="Buscar equipamento"
                  />
                </label>
                <button
                  type="button"
                  className="equip-botao equip-botao-secundario equip-botao-filtros"
                  onClick={abrirFiltros}
                  aria-haspopup="dialog"
                  aria-expanded={filtrosAberto}
                  aria-controls={filtrosAberto ? 'equip-dialogo-filtros' : undefined}
                  data-ativo={quantidadeFiltros > 0}
                  aria-label="Filtros"
                >
                  <IconePopup nome="filtros" aberto={filtrosAberto} /> Filtros
                  {quantidadeFiltros > 0 && (
                    <span className="equip-filtros-badge" aria-hidden="true">
                      {quantidadeFiltros}
                    </span>
                  )}
                </button>
              </div>
              <AbasDeslizantes
                filtro
                rotulo="Visualização de equipamentos"
                opcoes={[
                  { valor: 'frota', rotulo: 'Frota' },
                  { valor: 'calendario', rotulo: 'Calendário' },
                ]}
                valor={visao}
                aoAlterar={definirVisao}
                className="equip-visao"
              />
              {resumoFiltros.length > 0 && (
                <ul className="equip-filtros-aplicados" aria-label="Filtros aplicados">
                  {resumoFiltros.map((item) => (
                    <li key={item.campo}>
                      <button
                        type="button"
                        onClick={() => removerFiltro(item.campo)}
                        aria-label={`Remover filtro ${item.rotulo}`}
                      >
                        {item.rotulo}
                        <span aria-hidden="true">×</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="equip-recorte">
                <span role="status">
                  {consultandoFiltros
                    ? 'Consultando filtros no servidor…'
                    : `${visiveis.length} resultado${visiveis.length === 1 ? '' : 's'}`}
                </span>
                {(busca || quantidadeFiltros > 0) && (
                  <button className="equip-link" type="button" onClick={limparFiltros}>
                    Limpar filtros
                  </button>
                )}
                <span className="equip-origem">
                  <Icone nome="campo" tamanho={15} />{' '}
                  {demonstracao ? 'Cadastros deste dispositivo' : 'Cadastros do servidor'}
                </span>
              </div>
            </section>

            {erroFiltros ? (
              <div role="alert">
                <p>{erroFiltros}</p>
                <button type="button" onClick={repetirFiltros}>
                  Consultar filtros novamente
                </button>
              </div>
            ) : consultandoFiltros ? (
              <p role="status">Aguarde a consulta central.</p>
            ) : visao === 'calendario' ? (
              <CalendarioFrota
                key={`${filtros.inicio}:${filtros.fim}`}
                filtros={filtros}
                busca={busca}
                aoMudarPeriodo={(periodo) =>
                  aplicarFiltros({
                    ...filtros,
                    inicio: periodo?.inicio ?? '',
                    fim: periodo?.fim ?? '',
                  })
                }
              />
            ) : (
              <div className="equip-layout" data-detalhe={Boolean(selecionado)}>
                <ListaEquipamentos
                  equipamentos={visiveis}
                  idSelecionado={idSelecionado}
                  aoSelecionar={definirIdSelecionado}
                  semCadastros={equipamentos.length === 0}
                  aoLimparFiltros={limparFiltros}
                  aoCadastrar={() => abrirFormulario(null)}
                />
                {selecionado && (
                  <DetalheEquipamento
                    key={selecionado.id}
                    equipamento={selecionado}
                    central={!demonstracao}
                    aoFechar={fecharDetalhe}
                    aoEditar={() => abrirFormulario(selecionado.id)}
                  />
                )}
              </div>
            )}
            {!demonstracao && selecionado && (
              <>
                <HistoricoCadastroEquipamento equipamento={selecionado} />
                <UltimasLeiturasEquipamento id={selecionado.id} frota={selecionado.frota} />
                <AcoesCadastroEquipamento
                  key={selecionado.id}
                  equipamento={selecionado}
                  frentes={referencias.frentes}
                  salvando={salvando}
                  aoAlterar={alterarCadastro}
                />
                {selecionado.ativo && selecionado.versao !== undefined && (
                  <DeclararEstadoEquipamento
                    key={`estado-${selecionado.id}`}
                    versao={selecionado.versao}
                    salvando={salvando}
                    aoDeclarar={declararEstado}
                  />
                )}
              </>
            )}
          </div>
          <p className="equip-nota">
            <Icone nome="info" tamanho={16} /> A situação cadastral não representa liberação para
            operação.
          </p>
        </>
      )}

      {filtrosAberto && (
        <FiltrosEquipamentos
          referencias={demonstracao ? undefined : referencias}
          equipamentos={equipamentos}
          busca={busca}
          filtros={filtros}
          aoAplicar={(criterios) => {
            aplicarFiltros(criterios, false)
            if (criterios.inicio || criterios.fim) definirVisao('calendario')
          }}
          aoFechar={fecharFiltros}
        />
      )}
      {formularioAberto && (
        <FormularioEquipamento
          editando={Boolean(equipamentoEmEdicao)}
          rascunho={rascunho}
          erro={erroFormulario}
          conflito={conflitoEdicao}
          aoReaplicar={reaplicarEdicao}
          aoUsarCentral={usarCadastroCentral}
          aoAlterar={atualizarRascunho}
          aoSalvar={salvarFormulario}
          aoFechar={fecharFormulario}
          referencias={demonstracao ? undefined : referencias}
        />
      )}
    </main>
  )
}
