export function statusDoErro(erro: unknown): number | undefined {
  if (typeof erro !== 'object' || erro === null || !('status' in erro)) return undefined
  return typeof erro.status === 'number' ? erro.status : undefined
}
