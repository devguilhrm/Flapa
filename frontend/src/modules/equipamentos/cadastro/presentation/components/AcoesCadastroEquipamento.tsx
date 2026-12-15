import { useState, type FormEvent } from 'react'
import type { Equipamento } from '../../domain/dados'
import type { ReferenciaFrota } from '../../domain/cadastro-central'

export function AcoesCadastroEquipamento({
  equipamento,
  frentes,
  salvando,
  aoAlterar,
}: {
  equipamento: Equipamento
  frentes: ReferenciaFrota[]
  salvando: boolean
  aoAlterar: (
    operacao: 'situacao' | 'transferencia',
    motivo: string,
    frenteId?: string,
  ) => Promise<boolean>
}) {
  const [motivo, definirMotivo] = useState('')
  const [motivoTransferencia, definirMotivoTransferencia] = useState('')
  const [destino, definirDestino] = useState('')
  const [erro, definirErro] = useState('')
  async function situacao(evento: FormEvent) {
    evento.preventDefault()
    definirErro('')
    if (await aoAlterar('situacao', motivo)) definirMotivo('')
    else
      definirErro(
        'A alteração não foi confirmada. Consulte o aviso e recarregue a frota em caso de conflito.',
      )
  }
  return (
    <section aria-label="Alterações cadastrais" className="equip-detalhe">
      <h3>Situação e lotação</h3>
      <form
        onSubmit={(evento) => {
          void situacao(evento)
        }}
      >
        <label>
          Motivo da {equipamento.ativo ? 'baixa' : 'reativação'}
          <input
            required
            maxLength={4000}
            value={motivo}
            disabled={salvando}
            onChange={(evento) => definirMotivo(evento.target.value)}
          />
        </label>
        <button
          className="equip-botao equip-botao-secundario"
          disabled={salvando || !motivo.trim()}
          type="submit"
        >
          {equipamento.ativo ? 'Baixar equipamento' : 'Reativar equipamento'}
        </button>
      </form>
      {equipamento.ativo && (
        <form
          onSubmit={(evento) => {
            evento.preventDefault()
            definirErro('')
            void aoAlterar('transferencia', motivoTransferencia, destino).then((salvo) => {
              if (!salvo) definirErro('Transferência não confirmada. Consulte o aviso.')
              else {
                definirDestino('')
                definirMotivoTransferencia('')
              }
            })
          }}
        >
          <label>
            Frente de destino
            <select
              required
              disabled={salvando}
              value={destino}
              onChange={(evento) => definirDestino(evento.target.value)}
            >
              <option value="">Selecione</option>
              {frentes
                .filter((item) => item.id !== equipamento.frente_atual_id)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Motivo da transferência
            <input
              required
              maxLength={4000}
              value={motivoTransferencia}
              disabled={salvando}
              onChange={(evento) => definirMotivoTransferencia(evento.target.value)}
            />
          </label>
          <button
            className="equip-botao equip-botao-secundario"
            disabled={salvando || !destino || !motivoTransferencia.trim()}
            type="submit"
          >
            Transferir equipamento
          </button>
        </form>
      )}
      {erro && <p role="alert">{erro}</p>}
    </section>
  )
}
