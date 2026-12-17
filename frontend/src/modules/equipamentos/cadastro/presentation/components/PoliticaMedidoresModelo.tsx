import { useEffect, useState, type FormEvent } from 'react'
import { cadastroCentralEquipamentos } from '../../../../../app/composicao/equipamentos'
import type { ReferenciaFrota } from '../../domain/cadastro-central'
import type {
  AplicabilidadeMedidor,
  ComandoMedidores,
  ConfiguracaoMedidores,
} from '../../domain/medidores'

const modos: Record<AplicabilidadeMedidor, string> = {
  UNCONFIGURED: 'Não configurado',
  NOT_APPLICABLE: 'Não aplicável',
  OPTIONAL: 'Opcional',
  REQUIRED: 'Obrigatório',
}

export function PoliticaMedidoresModelo({ modelos }: { modelos: ReferenciaFrota[] }) {
  const [modelo, selecionar] = useState('')
  const [configuracao, definirConfiguracao] = useState<ConfiguracaoMedidores>()
  const [horimetro, definirHorimetro] = useState<AplicabilidadeMedidor>('UNCONFIGURED')
  const [hodometro, definirHodometro] = useState<AplicabilidadeMedidor>('UNCONFIGURED')
  const [motivo, definirMotivo] = useState('')
  const [comando, definirComando] = useState<ComandoMedidores>()
  const [erro, definirErro] = useState('')
  const [aviso, definirAviso] = useState('')
  const [salvando, definirSalvando] = useState(false)
  const [tentativa, definirTentativa] = useState(0)

  function aplicar(politica: ConfiguracaoMedidores) {
    definirConfiguracao(politica)
    definirHorimetro(politica.hourMeter)
    definirHodometro(politica.odometer)
  }

  useEffect(() => {
    definirConfiguracao(undefined)
    definirErro('')
    definirAviso('')
    if (!modelo) return
    const controller = new AbortController()
    void cadastroCentralEquipamentos
      .consultarMedidores(modelo, controller.signal)
      .then((politica) => {
        if (!controller.signal.aborted) aplicar(politica)
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted)
          definirErro(falha instanceof Error ? falha.message : String(falha))
      })
    return () => controller.abort()
  }, [modelo, tentativa])

  async function salvar(evento: FormEvent) {
    evento.preventDefault()
    if (
      !configuracao ||
      salvando ||
      horimetro === 'UNCONFIGURED' ||
      hodometro === 'UNCONFIGURED' ||
      !motivo.trim()
    )
      return
    const pedido = comando ?? {
      id: crypto.randomUUID(),
      expectedVersion: configuracao.version,
      hourMeter: horimetro,
      odometer: hodometro,
      reason: motivo.trim(),
    }
    definirComando(pedido)
    definirSalvando(true)
    definirErro('')
    definirAviso('')
    try {
      aplicar(await cadastroCentralEquipamentos.salvarMedidores(modelo, pedido))
      definirComando(undefined)
      definirMotivo('')
      definirAviso('Configuração de medidores confirmada.')
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : String(falha))
    } finally {
      definirSalvando(false)
    }
  }

  return (
    <form aria-label="Configuração de medidores por modelo" onSubmit={salvar}>
      <label>
        Modelo para configurar medidores
        <select
          value={modelo}
          disabled={Boolean(comando)}
          onChange={(evento) => selecionar(evento.target.value)}
        >
          <option value="">Selecione</option>
          {modelos.map((item) => (
            <option key={item.id} value={item.id}>
              {item.nome}
            </option>
          ))}
        </select>
      </label>
      {configuracao && (
        <>
          <p>Versão vigente: {configuracao.version || 'não configurada'}</p>
          <fieldset disabled={Boolean(comando)}>
            <legend>Aplicabilidade</legend>
            {(
              [
                ['Horímetro do modelo', horimetro, definirHorimetro],
                ['Hodômetro do modelo', hodometro, definirHodometro],
              ] as const
            ).map(([rotulo, valor, definir]) => (
              <label key={rotulo}>
                {rotulo}
                <select
                  value={valor}
                  onChange={(evento) => definir(evento.target.value as AplicabilidadeMedidor)}
                >
                  {Object.entries(modos).map(([modo, texto]) => (
                    <option key={modo} value={modo} disabled={modo === 'UNCONFIGURED'}>
                      {texto}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label>
              Motivo da configuração
              <input
                required
                maxLength={4000}
                value={motivo}
                onChange={(evento) => definirMotivo(evento.target.value)}
              />
            </label>
          </fieldset>
          <button
            disabled={
              salvando ||
              horimetro === 'UNCONFIGURED' ||
              hodometro === 'UNCONFIGURED' ||
              !motivo.trim()
            }
          >
            {comando ? 'Reenviar configuração' : 'Salvar configuração de medidores'}
          </button>
        </>
      )}
      {erro && <p role="alert">{erro}</p>}
      {erro && (
        <button
          type="button"
          disabled={salvando}
          onClick={() => {
            definirComando(undefined)
            definirMotivo('')
            definirTentativa((valor) => valor + 1)
          }}
        >
          {configuracao
            ? 'Descartar edição e consultar versão vigente'
            : 'Consultar configuração novamente'}
        </button>
      )}
      {aviso && <p role="status">{aviso}</p>}
    </form>
  )
}
