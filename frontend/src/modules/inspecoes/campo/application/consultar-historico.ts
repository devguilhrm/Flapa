import type { EstadoInspecaoCampo } from '../domain/dados'

export function podeConsultarCampo(
  registro: EstadoInspecaoCampo,
  autorId?: string,
  administrador = false,
) {
  return !registro.autor || administrador || registro.autor.id === autorId
}

export function consultarHistoricoCampo(registros: EstadoInspecaoCampo[], autorId?: string) {
  return registros
    .filter((item) => item.etapa === 'conclusao' && item.confirmadoEm && podeConsultarCampo(item, autorId))
    .sort((a, b) => (b.confirmadoEm ?? '').localeCompare(a.confirmadoEm ?? ''))
}
