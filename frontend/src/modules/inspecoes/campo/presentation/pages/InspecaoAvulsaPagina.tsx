import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CabecalhoOperacional } from '../../../../../components/layout/CabecalhoOperacional'
import { useInicioAvulso } from '../hooks/useInicioAvulso'
import { LeitorQrEquipamento } from '../components/LeitorQrEquipamento'
import '../styles/LeitorQrEquipamento.css'

export function InspecaoAvulsaPagina() {
  const navegar = useNavigate()
  const estado = useInicioAvulso((recibo) => navegar(`/inspecoes/${recibo.ordemId}/checklist`))
  const [codigo, definirCodigo] = useState('')
  return (
    <main className="pagina-atribuicoes pagina-operacional">
      <CabecalhoOperacional
        contexto="OPERAÇÃO / INSPEÇÃO AVULSA"
        titulo="Preparar inspeção"
        descricao="Selecione o equipamento e o checklist publicado para iniciar."
      />
      {estado.carregando && <p role="status">Consultando equipamentos da frente…</p>}
      {estado.erro && <p role="alert">{estado.erro}</p>}
      {estado.comando && (
        <p role="status">
          Abertura preservada neste dispositivo. Retome o mesmo envio para recuperar a inspeção.
        </p>
      )}
      <fieldset
        disabled={
          estado.retomadaBloqueada ||
          estado.carregando ||
          estado.enviando ||
          Boolean(estado.comando)
        }
      >
        {!estado.enviando && !estado.comando && (
          <LeitorQrEquipamento
            aoLer={(valor) => {
              definirCodigo(valor)
              estado.localizar(valor)
            }}
          />
        )}
        <label>
          Código QR ou UUID do equipamento
          <input value={codigo} onChange={(evento) => definirCodigo(evento.target.value)} />
        </label>
        <button type="button" onClick={() => estado.localizar(codigo)}>
          Localizar equipamento
        </button>
        {estado.opcoes.map(({ id, rotulo, filtro, valores }) => (
          <label key={id}>
            {rotulo}
            <select
              disabled={!valores.length}
              value={filtro}
              onChange={(evento) => estado.filtrarFrota(id, evento.target.value)}
            >
              <option value="">Todos</option>
              {valores.map(([valor, nome]) => (
                <option key={valor} value={valor}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Equipamento
          <select
            required
            value={estado.equipamentoId}
            onChange={(evento) => estado.definirEquipamento(evento.target.value)}
          >
            <option value="">Selecione o equipamento</option>
            {estado.equipamentos.map((item) => (
              <option key={item.id} value={item.id}>
                {item.frota} · {item.fabricante} {item.modelo}
              </option>
            ))}
          </select>
        </label>
        <label>
          Checklist
          <select
            required
            value={estado.checklistId}
            onChange={(evento) => estado.definirChecklist(evento.target.value)}
          >
            <option value="">Selecione o checklist</option>
            {estado.comando &&
              !estado.modelos.some((item) => item.id === estado.comando?.checklistVersionId) && (
                <option value={estado.comando.checklistVersionId}>
                  Checklist da abertura preservada
                </option>
              )}
            {estado.modelos.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
        </label>
        {estado.equipamentoId && !estado.modelos.length && (
          <p>Nenhum checklist publicado compatível disponível.</p>
        )}
      </fieldset>
      <button
        type="button"
        className="button primary"
        disabled={
          estado.retomadaBloqueada || estado.corrigivel || estado.enviando || !estado.checklistId
        }
        onClick={() => void estado.iniciar()}
      >
        {estado.enviando
          ? 'Iniciando inspeção…'
          : estado.comando
            ? 'Reenviar abertura'
            : 'Iniciar inspeção'}
      </button>
      {estado.corrigivel && (
        <button type="button" onClick={() => void estado.corrigir()}>
          Corrigir abertura rejeitada
        </button>
      )}
      {!estado.comando && (
        <button type="button" onClick={estado.atualizar}>
          Atualizar referências
        </button>
      )}
      <Link to="/inspecoes">Voltar às inspeções</Link>
    </main>
  )
}
