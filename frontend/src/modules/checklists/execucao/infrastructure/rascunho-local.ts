import { chaveContextual } from '../../../../lib/contexto-local'
import type { RespostaChecklist } from '../../preenchimento/domain/dados'

type RascunhoLocal = { versaoLock: number; respostas: Record<string, RespostaChecklist> }

export function chaveRascunho(inspecaoId: string) {
  return chaveContextual(`flapa-checklist-inspecao-${inspecaoId}`)
}

export function lerRascunho(inspecaoId: string): RascunhoLocal {
  try {
    const salvo = localStorage.getItem(chaveRascunho(inspecaoId))
    return salvo ? (JSON.parse(salvo) as RascunhoLocal) : { versaoLock: 1, respostas: {} }
  } catch {
    return { versaoLock: 1, respostas: {} }
  }
}

export function gravarRascunho(id: string, dados: RascunhoLocal) {
  localStorage.setItem(chaveRascunho(id), JSON.stringify(dados))
}

export function consultarRespostasRascunho(id: string): Record<string, RespostaChecklist> | null {
  const salvo = localStorage.getItem(chaveRascunho(id))
  return salvo ? JSON.parse(salvo).respostas : null
}
