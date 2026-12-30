import type { ChangeEvent } from 'react'
import { equipamentosCampo, gruposCampo } from '../../../../../app/composicao/campo'
import imgClock from '../../../../../assets/inspecao-campo/imgClock.svg'
import { IconeEquipamento } from '../../../../../components/Icone'
import { type CondicaoCampo, type EstadoInspecaoCampo, type ItemCampo } from '../../domain/dados'
import { BotaoCampo } from './BotaoCampo'
import { AnexosCampo } from './AnexosCampo'
import type { AnexoCampo } from '../../domain/anexos'

type Equipamento = (typeof equipamentosCampo)[number]

function numero(valor: number) {
  return String(valor).padStart(2, '0')
}

export function OcorrenciaCampo({
  equipamento,
  item,
  descricao,
  anexos,
  aoDescrever,
  aoAnexar,
  aoRemover,
  ocupado,
}: {
  equipamento: Equipamento
  item: ItemCampo
  descricao: string
  anexos: AnexoCampo[]
  aoDescrever: (descricao: string) => void
  aoAnexar: (evento: ChangeEvent<HTMLInputElement>) => void
  aoRemover: (indice: number) => void
  ocupado: boolean
}) {
  const grupo =
    gruposCampo.find((grupoAtual) =>
      grupoAtual.itens.some((itemAtual) => itemAtual.numero === item.numero),
    ) ?? gruposCampo[0]

  return (
    <div className="campo-ocorrencia-layout">
      <section className="campo-cartao campo-ocorrencia-item">
        <p className="campo-kicker">ITEM NÃO CONFORME</p>
        <h2>
          {numero(item.numero)} {item.titulo}
        </h2>
        <p className="campo-perigo">Não conforme</p>
        <small className="identidade-frota">
          <IconeEquipamento categoria={equipamento.categoria} />
          {equipamento.id} Checklist pré-uso v1.0
        </small>
        <small>
          Grupo {numero(gruposCampo.indexOf(grupo) + 1)} {grupo.titulo}
        </small>
      </section>
      <section className="campo-ocorrencia-formulario" aria-label="Registro da ocorrência">
        <label className="campo-campo campo-descricao">
          <strong>Descreva o problema *</strong>
          <textarea
            value={descricao}
            onChange={(evento) => aoDescrever(evento.target.value)}
            rows={4}
            required
          />
        </label>
        <p className="campo-ajuda">Descrição obrigatória para salvar a ocorrência.</p>
        <div className="campo-evidencias">
          <div>
            <strong>Evidências</strong>
            <span>{anexos.length} anexos</span>
          </div>
          <label className="campo-botao secundario">
            Adicionar foto ou vídeo
            <input type="file" accept="image/png,image/jpeg,video/mp4" multiple disabled={ocupado} onChange={aoAnexar} />
          </label>
          <small>Fotos PNG/JPEG e vídeos MP4 de até 10 MiB por arquivo. Remoções são aplicadas ao salvar a ocorrência.</small>
          <AnexosCampo anexos={anexos} aoRemover={aoRemover} ocupado={ocupado} />
        </div>
      </section>
      <aside className="campo-ocorrencia-aside">
        <div className="campo-dado">
          <strong>Criticidade</strong>
          <span>A definir pelo responsável</span>
          <small>Disponível para edição somente com autorização.</small>
        </div>
        <div className="campo-aviso">
          <strong>A ocorrência não autoriza a operação.</strong>
          <span>Siga o procedimento definido para avaliação.</span>
        </div>
      </aside>
    </div>
  )
}

export function RevisaoCampo({
  equipamento,
  estado,
  pendencias,
  ocorrencias,
  contagem,
  aoRevisar,
  aoIrAoItem,
}: {
  equipamento: Equipamento
  estado: EstadoInspecaoCampo
  pendencias: string[]
  ocorrencias: ItemCampo[]
  contagem: (condicao: CondicaoCampo) => number
  aoRevisar: () => void
  aoIrAoItem: (item: ItemCampo) => void
}) {
  return (
    <div className="campo-revisao-layout">
      <section className="campo-cartao campo-revisao-identidade">
        <p className="campo-kicker">REGISTRO EM REVISÃO</p>
        <h2>{estado.codigo ?? 'INS-0042'} Revisão 1</h2>
        <p className="identidade-frota">
          <IconeEquipamento categoria={equipamento.categoria} />
          {equipamento.id} {equipamento.nome}
        </p>
        <small>Horímetro: {estado.horimetro} h</small>
        <small>Marcos Oliveira {estado.frente}</small>
        <small>Checklist pré-uso v1.0</small>
      </section>
      <div className="campo-totais">
        <div>
          <strong>{contagem('conforme')}</strong>
          <span>Conformes</span>
        </div>
        <div>
          <strong>{contagem('nao-conforme')}</strong>
          <span>Não conformes</span>
        </div>
        <div>
          <strong>{contagem('na')}</strong>
          <span>N/A</span>
        </div>
      </div>
      <div className="campo-pendencias">
        <p>
          <strong>{pendencias.length}</strong>{' '}
          {pendencias.length === 1 ? 'item pendente' : 'itens pendentes'}
        </p>
        <BotaoCampo secundario onClick={aoRevisar}>
          Revisar
        </BotaoCampo>
      </div>
      {pendencias.length > 0 && (
        <ul className="campo-pendencias-lista">
          {pendencias.map((pendencia) => (
            <li key={pendencia}>{pendencia}</li>
          ))}
        </ul>
      )}
      {ocorrencias.map((item) => (
        <section className="campo-cartao campo-ocorrencia-resumo" key={item.numero}>
          <h3>
            {numero(item.numero)} {item.titulo}
          </h3>
          <p className="campo-perigo">Não conforme Criticidade a definir</p>
          <div>
            <small>{estado.ocorrencias[item.numero]?.anexos.length ?? 0} anexos</small>
            <BotaoCampo secundario onClick={() => aoIrAoItem(item)}>
              Ir ao item
            </BotaoCampo>
          </div>
        </section>
      ))}
      <div className="campo-dado campo-revisao-confirmacao">
        <strong>Confirmação eletrônica Revisão 1</strong>
        <small>
          Sem certificado digital. Offline, a confirmação fica local e aguarda recebimento e
          verificação.
        </small>
      </div>
    </div>
  )
}

export function ConclusaoCampo({
  codigo,
  equipamento,
  dataConfirmacao,
  respondidos,
  ocorrencias,
  totalAnexos,
}: {
  codigo: string
  equipamento: Equipamento
  dataConfirmacao: string
  respondidos: number
  ocorrencias: number
  totalAnexos: number
}) {
  return (
    <div className="campo-conclusao-layout">
      <section className="campo-conclusao-sucesso" aria-labelledby="campo-conclusao-titulo">
        <span className="campo-conclusao-marca" aria-hidden="true">
          ✓
        </span>
        <div>
          <p>REGISTRO LOCAL</p>
          <h1 id="campo-conclusao-titulo">Inspeção salva</h1>
          <span>Respostas e confirmação disponíveis neste dispositivo.</span>
        </div>
      </section>

      <section className="campo-conclusao-registro" aria-labelledby="campo-comprovante-titulo">
        <header className="campo-conclusao-registro-cabecalho">
          <div>
            <p>COMPROVANTE LOCAL</p>
            <h2 id="campo-comprovante-titulo">{codigo}</h2>
          </div>
          <span>Revisão 1</span>
        </header>
        <div className="campo-conclusao-equipamento">
          <IconeEquipamento categoria={equipamento.categoria} />
          <div>
            <strong>{equipamento.id}</strong>
            <span>{equipamento.nome}</span>
          </div>
        </div>
        <dl className="campo-conclusao-dados">
          <div>
            <dt>Confirmada em</dt>
            <dd>
              {dataConfirmacao}
              <small>Horário do dispositivo</small>
            </dd>
          </div>
          <div>
            <dt>Respostas</dt>
            <dd>{respondidos}</dd>
          </div>
          <div>
            <dt>{ocorrencias === 1 ? 'Ocorrência' : 'Ocorrências'}</dt>
            <dd>{ocorrencias}</dd>
          </div>
          <div>
            <dt>Anexos</dt>
            <dd>{totalAnexos}</dd>
          </div>
        </dl>
      </section>

      <section className="campo-conclusao-status" aria-label="Situação do registro">
        <article className="campo-conclusao-status-item">
          <span className="campo-conclusao-status-icone" aria-hidden="true">
            <img src={imgClock} alt="" />
          </span>
          <div>
            <h2>Aguardando envio</h2>
            <p>O servidor ainda não confirmou o recebimento.</p>
          </div>
        </article>
        <article className="campo-conclusao-status-item">
          <span className="campo-conclusao-status-icone" aria-hidden="true">
            2
          </span>
          <div>
            <h2>Validação não iniciada</h2>
            <p>Depende do recebimento e do procedimento definido.</p>
          </div>
        </article>
      </section>
    </div>
  )
}
