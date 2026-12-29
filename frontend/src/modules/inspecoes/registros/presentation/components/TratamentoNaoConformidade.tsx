import type {
  AtualizacaoTratamento,
  NaoConformidade,
  SituacaoNaoConformidade,
} from '../../../ocorrencias/domain/dados'
import { rotulosNaoConformidade } from '../../domain/consulta'
import '../styles/TratamentoNaoConformidade.css'

export function TratamentoNaoConformidade({
  item,
  erro,
  aoSalvar,
  aoEncaminhar,
}: {
  item: NaoConformidade
  erro: string
  aoSalvar: (id: string, atualizacao: AtualizacaoTratamento) => void
  aoEncaminhar: (id: string) => void
}) {
  return (
    <div className="detalhe-tratamento-nc">
      {item.podeImpedirUso && (
        <div className="encaminhamento-autoridade">
          <div>
            <strong>Encaminhamento de segurança</strong>
            <span>Responsável pela avaliação operacional.</span>
          </div>
          <button
            type="button"
            className="button secondary"
            disabled={item.encaminhadaAutoridade}
            onClick={() => aoEncaminhar(item.id)}
          >
            {item.encaminhadaAutoridade ? 'Encaminhamento registrado' : 'Registrar encaminhamento'}
          </button>
        </div>
      )}

      <form
        className="formulario-tratamento-nc"
        aria-label={`Tratamento de ${item.codigo}`}
        onSubmit={(evento) => {
          evento.preventDefault()
          const dados = new FormData(evento.currentTarget)
          aoSalvar(item.id, {
            responsavel: String(dados.get('responsavel') ?? '').trim(),
            prazo: String(dados.get('prazo') ?? '').trim(),
            situacao: String(dados.get('situacao')) as SituacaoNaoConformidade,
            acaoCorretiva: String(dados.get('acaoCorretiva') ?? ''),
            evidenciaPosterior: String(dados.get('evidenciaPosterior') ?? ''),
            correcaoVerificada: dados.get('correcaoVerificada') === 'on',
          })
        }}
      >
        <header className="nc-form-cabecalho">
          <h4>Tratamento da ocorrência</h4>
          <p>Defina o responsável e registre a correção e suas evidências.</p>
        </header>
        <fieldset className="nc-form-grupo">
          <legend>Responsável e prazo</legend>
          <div className="nc-form-grade">
            <label>
              Responsável
              <input
                name="responsavel"
                defaultValue={item.responsavel}
                placeholder="Nome do responsável"
              />
            </label>
            <label>
              Prazo
              <input name="prazo" defaultValue={item.prazo} placeholder="Ex.: 24/11/2026, 14:00" />
            </label>
            <label>
              Situação
              <select name="situacao" defaultValue={item.situacao}>
                {Object.entries(rotulosNaoConformidade).map(([valor, rotulo]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>
        <fieldset className="nc-form-grupo">
          <legend>Correção e evidências</legend>
          <div className="nc-form-grade">
            <label className="campo-amplo-nc">
              Ação corretiva
              <textarea
                name="acaoCorretiva"
                defaultValue={item.acaoCorretiva}
                rows={3}
                placeholder="Descreva a ação realizada ou planejada."
              />
            </label>
            <label className="campo-amplo-nc">
              Referência da evidência posterior
              <input
                name="evidenciaPosterior"
                defaultValue={item.evidenciaPosterior}
                placeholder="Informe o nome ou referência do arquivo anexado"
              />
            </label>
            <label className="verificacao-correcao">
              <input
                type="checkbox"
                name="correcaoVerificada"
                defaultChecked={item.correcaoVerificada}
                disabled={!item.verificacaoExigida}
              />
              {item.verificacaoExigida
                ? 'Correção verificada (obrigatória para concluir)'
                : 'Esta ocorrência não exige verificação adicional'}
            </label>
          </div>
        </fieldset>
        {erro && (
          <p className="erro-tratamento-nc t-erro-formulario" role="alert">
            {erro}
          </p>
        )}
        <footer className="nc-form-acoes">
          <button type="submit" className="button primary">
            Salvar tratamento
          </button>
        </footer>
      </form>

      <section className="historico-nao-conformidade" aria-label={`Histórico de ${item.codigo}`}>
        <h4>Histórico de alterações</h4>
        <ol>
          {[...item.historico].reverse().map((evento) => (
            <li key={evento.id}>
              <span>
                {evento.quando} {evento.ator}
              </span>
              <p>{evento.evento}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
