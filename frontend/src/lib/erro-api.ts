export class ErroApi extends Error {
  constructor(
    public readonly status: number,
    detalhe: string,
    public readonly code?: string,
    public readonly fields?: Record<string, string[]>,
  ) {
    super(
      [
        detalhe,
        ...Object.entries(fields ?? {}).flatMap(([campo, mensagens]) =>
          mensagens.map((mensagem) => `${campo}: ${mensagem}`),
        ),
      ].join(' '),
    )
    this.name = 'ErroApi'
  }
}

export function interpretarErroApi(status: number, corpo: unknown): ErroApi {
  let detalhe = `A API respondeu com erro (${status}).`
  let code: string | undefined
  const fields: Record<string, string[]> = {}
  if (typeof corpo === 'object' && corpo !== null) {
    if ('detail' in corpo && typeof corpo.detail === 'string') detalhe = corpo.detail
    if ('code' in corpo && typeof corpo.code === 'string') code = corpo.code
    if ('fields' in corpo && typeof corpo.fields === 'object' && corpo.fields !== null) {
      for (const [field, messages] of Object.entries(corpo.fields)) {
        if (Array.isArray(messages) && messages.every((message) => typeof message === 'string'))
          fields[field] = messages
      }
    }
    if ('fieldErrors' in corpo && Array.isArray(corpo.fieldErrors)) {
      for (const item of corpo.fieldErrors) {
        if (typeof item !== 'object' || item === null) continue
        if (
          'field' in item &&
          'message' in item &&
          typeof item.field === 'string' &&
          typeof item.message === 'string'
        ) {
          fields[item.field] = [...(fields[item.field] ?? []), item.message]
        }
      }
    }
  }
  return new ErroApi(status, detalhe, code, Object.keys(fields).length ? fields : undefined)
}
