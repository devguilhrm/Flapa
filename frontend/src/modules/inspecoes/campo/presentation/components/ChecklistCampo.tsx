import { useState } from 'react'
import {
  gruposCampo,
  consultarPendenciasCampo as pendenciasCampo,
} from '../../../../../app/composicao/campo'
import imgCheck2 from '../../../../../assets/inspecao-campo/imgCheck2.svg'
import imgInfo from '../../../../../assets/inspecao-campo/imgInfo.svg'
import { CardResize } from '../../../../../components/layout/CardResize'
import { AbasDeslizantes } from '../../../../../components/navigation/AbasDeslizantes'
import { type CondicaoCampo, type EstadoInspecaoCampo, type ItemCampo } from '../../domain/dados'
import { BotaoCampo } from './BotaoCampo'

const rotulosCondicao: Record<CondicaoCampo, string> = {
  conforme: 'Conforme',
  'nao-conforme': 'Não conforme',
  na: 'N/A',
}
const atalhosGrupos = gruposCampo.map((grupo) => ({
  valor: grupo.id,
  rotulo: grupo.titulo,
  painel: `campo-grupo-${grupo.id}`,
}))

export function ChecklistCampo({
  estado,
  aoResponder,
  aoRegistrarOcorrencia,
  aoInformarItem,
}: {
  estado: EstadoInspecaoCampo
  aoResponder: (item: ItemCampo, condicao: CondicaoCampo) => void
  aoRegistrarOcorrencia: (item: ItemCampo) => void
  aoInformarItem: (item: ItemCampo) => void
}) {
  const [grupoAtivo, definirGrupoAtivo] = useState(gruposCampo[0].id)
  const itens = gruposCampo.flatMap((grupo) => grupo.itens)
  const respondidos = itens.filter((item) => estado.respostas[item.numero]).length
  const pendencias = pendenciasCampo(estado)

  function irAoGrupo(id: string) {
    definirGrupoAtivo(id)
    document.getElementById(`campo-grupo-${id}`)?.scrollIntoView?.({
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: 'start',
    })
  }

  return (
    <>
      <section className="campo-progresso" aria-label="Progresso do checklist">
        <div>
          <strong>{respondidos}</strong> de {itens.length} itens respondidos
        </div>
        <div
          className="campo-trilho"
          role="progressbar"
          aria-valuenow={respondidos}
          aria-valuemin={0}
          aria-valuemax={itens.length}
        >
          <span style={{ width: `${(respondidos / itens.length) * 100}%` }} />
        </div>
        <small>
          {pendencias.length
            ? `${pendencias.length} ${pendencias.length === 1 ? 'pendência' : 'pendências'} para revisar`
            : 'Todos os itens respondidos. Pronto para revisar.'}
        </small>
        <AbasDeslizantes
          filtro
          className="campo-grupos"
          rotulo="Grupos do checklist"
          valor={grupoAtivo}
          aoAlterar={irAoGrupo}
          opcoes={atalhosGrupos}
        />
      </section>
      {gruposCampo.map((grupo, indice) => (
        <section className="campo-grupo" id={`campo-grupo-${grupo.id}`} key={grupo.id}>
          <h2>
            {String(indice + 1).padStart(2, '0')} {grupo.titulo}
          </h2>
          {grupo.itens.map((item) => (
            <article className="campo-item" key={item.numero}>
              <div className="campo-item-titulo">
                <h3>
                  {String(item.numero).padStart(2, '0')} {item.titulo}
                </h3>
                <button
                  type="button"
                  onClick={() => aoInformarItem(item)}
                  aria-label={`Informação sobre ${item.titulo}`}
                >
                  <img src={imgInfo} alt="" />
                </button>
              </div>
              <div>
                <div
                  className="campo-respostas"
                  role="group"
                  aria-label={`Resposta para ${item.titulo}`}
                >
                  {(['conforme', 'nao-conforme', 'na'] as CondicaoCampo[]).map((condicao) => (
                    <button
                      key={condicao}
                      type="button"
                      aria-pressed={estado.respostas[item.numero] === condicao}
                      className={
                        estado.respostas[item.numero] === condicao ? `ativa ${condicao}` : ''
                      }
                      onClick={() => aoResponder(item, condicao)}
                    >
                      {estado.respostas[item.numero] === condicao && condicao !== 'na' && (
                        <img src={imgCheck2} alt="" />
                      )}
                      {rotulosCondicao[condicao]}
                    </button>
                  ))}
                </div>
                <CardResize>
                  {estado.respostas[item.numero] === 'nao-conforme' && (
                    <div className="campo-resposta-nc">
                      <p>
                        {estado.ocorrencias[item.numero]?.descricao ||
                          'Descreva a ocorrência para concluir.'}
                      </p>
                      <BotaoCampo secundario onClick={() => aoRegistrarOcorrencia(item)}>
                        {estado.ocorrencias[item.numero]?.descricao
                          ? 'Editar ocorrência'
                          : 'Registrar ocorrência'}
                      </BotaoCampo>
                    </div>
                  )}
                </CardResize>
              </div>
            </article>
          ))}
          {indice > 0 && (
            <p className="campo-nota-tecnica">Consulte os critérios de inspeção do equipamento.</p>
          )}
        </section>
      ))}
    </>
  )
}
