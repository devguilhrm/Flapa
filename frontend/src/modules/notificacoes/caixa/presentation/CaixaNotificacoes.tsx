import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { caixaAvisos } from '../../../../app/composicao/notificacoes'
import { modoDemonstracao } from '../../../../app/composicao/sessao'
import { CabecalhoOperacional } from '../../../../components/layout/CabecalhoOperacional'
import { useGravacoesApi } from '../../../../lib/useGravacoesApi'
import { instanteNoFuso } from '../../../../lib/datetime'
import { destinoAviso, tiposAviso, type PaginaAvisos, type ResumoInspecoes } from '../domain/dados'
import './Notificacoes.css'
export function CaixaNotificacoes() {
  const [parametros, definirParametros] = useSearchParams()
  const [pagina, definirPagina] = useState<PaginaAvisos | null>(null)
  const [resumo, definirResumo] = useState<ResumoInspecoes | null>(null)
  const [erro, definirErro] = useState('')
  const [carregando, definirCarregando] = useState(true)
  const [tentativa, definirTentativa] = useState(0)
  const [salvando, definirSalvando] = useState(false)
  const gravacoes = useGravacoesApi()
  const leitura = parametros.get('leitura') ?? 'todas',
    tipo = parametros.get('tipo') ?? '',
    criticidade = parametros.get('criticidade') ?? '',
    de = parametros.get('de') ?? '',
    ate = parametros.get('ate') ?? ''
  const offset = Number(parametros.get('pagina') ?? '0')
  useEffect(() => {
    if (modoDemonstracao()) {
      definirCarregando(false)
      return
    }
    const controller = new AbortController()
    let ocupado = false
    definirCarregando(true)
    definirErro('')
    async function atualizar() {
      if (ocupado) return
      ocupado = true
      try {
        const [p, s] = await Promise.allSettled([
          caixaAvisos.listar(
            {
              ...(leitura !== 'todas' ? { unread: String(leitura === 'nao-lidas') } : {}),
              ...(tipo ? { type: tipo } : {}),
              ...(criticidade ? { severity: criticidade } : {}),
              ...(de ? { from: instanteNoFuso(de) } : {}),
              ...(ate ? { to: instanteNoFuso(ate) } : {}),
              offset: String(Number.isSafeInteger(offset) && offset >= 0 ? offset : 0),
            },
            controller.signal,
          ),
          caixaAvisos.resumo(controller.signal),
        ])
        if (p.status === 'rejected') throw p.reason
        if (s.status === 'rejected') throw s.reason
        if (!controller.signal.aborted) {
          definirPagina(p.value)
          definirResumo(s.value)
          definirErro('')
        }
      } catch (falha) {
        if (!controller.signal.aborted)
          definirErro(
            falha instanceof Error ? falha.message : 'Não foi possível consultar os avisos.',
          )
      } finally {
        ocupado = false
        if (!controller.signal.aborted) definirCarregando(false)
      }
    }
    void atualizar()
    const timer = setInterval(() => void atualizar(), 20000)
    return () => {
      clearInterval(timer)
      controller.abort()
    }
  }, [leitura, tipo, criticidade, de, ate, offset, gravacoes, tentativa])
  function filtrar(campo: string, valor: string) {
    const proximo = new URLSearchParams(parametros)
    if (valor) proximo.set(campo, valor)
    else proximo.delete(campo)
    if (campo !== 'pagina') proximo.delete('pagina')
    definirParametros(proximo, { replace: true })
  }
  async function ler(id: string) {
    definirSalvando(true)
    try {
      await caixaAvisos.ler(id)
      definirTentativa((n) => n + 1)
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível registrar a leitura.')
    } finally {
      definirSalvando(false)
    }
  }
  return (
    <main className="pagina-operacional caixa-notificacoes">
      <CabecalhoOperacional
        contexto="OPERAÇÃO / AVISOS"
        titulo="Notificações"
        descricao="Consulte os fatos da operação e abra o registro de origem."
        detalhe="Caixa interna · leitura registrada somente pela sua ação"
      />
      {modoDemonstracao() ? (
        <p role="note">
          A caixa operacional está disponível no ambiente integrado. Selecione um usuário e frente
          da API para consultar avisos reais.
        </p>
      ) : (
        <>
          <div className="filtros-notificacoes" aria-label="Filtros dos avisos">
            <label>
              Leitura
              <select value={leitura} onChange={(e) => filtrar('leitura', e.target.value)}>
                <option value="todas">Todas</option>
                <option value="nao-lidas">Não lidas</option>
                <option value="lidas">Lidas</option>
              </select>
            </label>
            <label>
              Tipo de aviso
              <select value={tipo} onChange={(e) => filtrar('tipo', e.target.value)}>
                <option value="">Todos</option>
                {Object.entries(tiposAviso).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Criticidade
              <select value={criticidade} onChange={(e) => filtrar('criticidade', e.target.value)}>
                <option value="">Todas</option>
                <option value="CRITICAL">Crítica</option>
                <option value="HIGH">Alta</option>
                <option value="MEDIUM">Média</option>
                <option value="LOW">Baixa</option>
                <option value="INFO">Informativa</option>
              </select>
            </label>
            <label>
              A partir de (Recife)
              <input
                type="datetime-local"
                value={de}
                onChange={(e) => filtrar('de', e.target.value)}
              />
            </label>
            <label>
              Antes de (Recife)
              <input
                type="datetime-local"
                value={ate}
                onChange={(e) => filtrar('ate', e.target.value)}
              />
            </label>
          </div>
          <button
            type="button"
            className="button secondary"
            onClick={() => definirTentativa((n) => n + 1)}
          >
            Atualizar caixa
          </button>
          {carregando && <p role="status">Consultando avisos…</p>}
          {erro && <p role="alert">{erro}</p>}
          {!carregando && !erro && pagina && (
            <>
              {resumo?.enabled && (
                <section className="resumo-notificacoes" aria-label="Resumo interno de inspeções">
                  <h2>Resumo de inspeções</h2>
                  <p>Apuração: {new Date(resumo.asOf).toLocaleString('pt-BR')}</p>
                  <dl>
                    <div>
                      <dt>Em aberto</dt>
                      <dd>{resumo.openOrders}</dd>
                    </div>
                    <div>
                      <dt>Em execução</dt>
                      <dd>{resumo.inProgressOrders}</dd>
                    </div>
                    <div>
                      <dt>Concluídas</dt>
                      <dd>{resumo.completedOrders}</dd>
                    </div>
                    <div>
                      <dt>Inspeções com NC</dt>
                      <dd>{resumo.ordersWithNonconformities}</dd>
                    </div>
                  </dl>
                </section>
              )}
              <p>{pagina.total} avisos encontrados</p>
              <ul className="lista-notificacoes">
                {pagina.itens.map((a) => (
                  <li
                    className={`aviso aviso-${a.criticidade.toLowerCase()} ${a.lidaEm ? 'aviso-lido' : ''}`}
                    key={a.id}
                  >
                    <h2>
                      {tiposAviso[a.tipo] ?? 'Atualização da operação'}
                      {a.tipo === 'ServiceOrderCompleted' && a.ncId ? ' com NC' : ''}
                    </h2>
                    <p>{a.motivo}</p>
                    <p>
                      {a.lidaEm ? 'Lida' : 'Não lida'} ·{' '}
                      {a.criticidade === 'CRITICAL'
                        ? 'Criticidade crítica'
                        : a.criticidade === 'HIGH'
                          ? 'Criticidade alta'
                          : 'Aviso da operação'}
                    </p>
                    <p>
                      {a.ocorridaEm ? 'Fato em' : 'Recebida em'}{' '}
                      {new Date(a.ocorridaEm ?? a.recebidaEm).toLocaleString('pt-BR', {
                        timeZone: 'America/Recife',
                      })}
                    </p>
                    <div className="acoes-aviso">
                      <Link to={destinoAviso(a)}>Abrir origem</Link>
                      {a.ncId && !a.tipo.startsWith('NONCONFORMITY_') && (
                        <Link to={`/nao-conformidades/${a.ncId}`}>Consultar NC</Link>
                      )}
                      {!a.lidaEm && (
                        <button
                          className="button secondary"
                          disabled={salvando}
                          onClick={() => void ler(a.id)}
                        >
                          Marcar como lida
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {!pagina.itens.length && <p>Nenhum aviso encontrado para este recorte.</p>}
              <nav aria-label="Páginas de notificações">
                <button
                  className="button secondary"
                  disabled={pagina.offset === 0}
                  onClick={() =>
                    filtrar('pagina', String(Math.max(0, pagina.offset - pagina.limite)))
                  }
                >
                  Anterior
                </button>
                <span>
                  {pagina.offset + 1}–{pagina.offset + pagina.itens.length} de {pagina.total}
                </span>
                <button
                  className="button secondary"
                  disabled={!pagina.temProxima}
                  onClick={() => filtrar('pagina', String(pagina.offset + pagina.limite))}
                >
                  Próxima
                </button>
              </nav>
            </>
          )}
        </>
      )}
    </main>
  )
}
