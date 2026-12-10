/** Modelo exponencial: pressupõe taxa de falhas constante durante o horizonte consultado. */
export function estimarConfiabilidade(horas: number, mtbf: number | null): number | null {
  if (!Number.isFinite(horas) || horas < 0 || mtbf === null || !Number.isFinite(mtbf) || mtbf <= 0)
    return null
  return Math.exp(-horas / mtbf)
}
