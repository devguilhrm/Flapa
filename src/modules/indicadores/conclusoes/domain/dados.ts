export type DiaConclusoes = { dia: string; rotulo: string; valor: number }

export type RegistroConclusoes = {
  codigo: string
  frota: string
  categoria?: string
  responsavel: string
  frente: string
  situacao: string
  inicio?: Date
  conclusao?: Date
  resultado?: string
  respostasConcluidas: { nc: number }
}

export type AgendamentoConclusoes = {
  programadaPara: string
  situacao: string
  frente: string
  frota: string
  inspetor: string
}

export type OcorrenciaConclusoes = { inspecaoCodigo: string; situacao: string }
export type FonteAgendaConclusoes = { listar: (agora: Date) => AgendamentoConclusoes[] }

export type PontoConclusoes = DiaConclusoes & {
  executores?: { nome: string; quantidade: number }[]
  naoExecutadas: number | null
  comNc: number
  ncIdentificadas: number
  ncAnalisadas: number
  taxaAnalise: number | null
}

export type AnaliseConclusoes = {
  pontos: PontoConclusoes[]
  totais: {
    concluidas: number
    naoExecutadas: number | null
    comNc: number
    ncIdentificadas: number
    ncAnalisadas: number
    taxaAnalise: number | null
  }
  agendaIndisponivel: boolean
}

export type EquipamentoComNc = {
  frota: string
  categoria?: string
  inspecoes: number
  nc: number
  ultimaConclusao: string
}
