import { useState } from 'react'
import { Link } from 'react-router-dom'
import { consultarHistoricoPessoalCampo, equipamentosCampo } from '../../../../../app/composicao/campo'
import type { EstadoInspecaoCampo } from '../../domain/dados'
import '../styles/HistoricoInspecoesCampo.css'

function consultar(): { registros: EstadoInspecaoCampo[]; erro: string } {
  try {
    return { registros: consultarHistoricoPessoalCampo(), erro: '' }
  } catch {
    return { registros: [], erro: 'Não foi possível consultar o histórico neste dispositivo.' }
  }
}

export function HistoricoInspecoesCampo() {
  const [{ registros, erro }, atualizar] = useState(consultar)
  return (
    <section className="atribuicoes-painel historico-campo" id="historico-inspecoes" aria-labelledby="titulo-historico-campo">
      <div className="atribuicoes-cabecalho">
        <div>
          <span className="atribuicoes-sobrelinha">MINHAS INSPEÇÕES REALIZADAS</span>
          <h2 id="titulo-historico-campo">Histórico de inspeções</h2>
          <p>Confirmações salvas neste navegador. O recebimento pelo servidor ainda não foi realizado no modo demo.</p>
        </div>
        <button type="button" className="button secondary" onClick={() => atualizar(consultar())}>Atualizar histórico</button>
      </div>
      {erro ? <p role="alert">{erro}</p> : registros.length === 0 ? (
        <p role="status">Nenhuma inspeção confirmada neste dispositivo.</p>
      ) : (
        <div className="atribuicoes-grade">
          {registros.map((item) => (
            <article className="atribuicao-card" key={item.id}>
              <h3>{item.codigo}</h3>
              <p>{item.equipamentoId} · {equipamentosCampo.find((eq) => eq.id === item.equipamentoId)?.nome}</p>
              <p>{item.frente}</p>
              <time dateTime={item.confirmadoEm}>{new Date(item.confirmadoEm!).toLocaleString('pt-BR')}</time>
              <p>Confirmada no dispositivo · envio pendente</p>
              {!item.autor && <small>Registro legado sem autoria identificada.</small>}
              <Link className="atribuicao-acao" to={`/inspecao-campo?inspecaoId=${encodeURIComponent(item.id ?? 'campo-local')}`}>Consultar {item.codigo}</Link>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
