import { historicoOperacional } from '../../app/composicao'
import { servicoEquipamentos } from '../equipamentos/cadastro'

import type { NaoConformidade } from '../../modules/inspecoes/ocorrencias/domain/dados'
export type {
  SituacaoNaoConformidade,
  CriticidadeNaoConformidade,
  NaoConformidade,
  AtualizacaoTratamento,
} from '../../modules/inspecoes/ocorrencias/domain/dados'

const naoConformidadesIniciais: NaoConformidade[] = [
  {
    id: 'nc-001',
    codigo: 'NC-024',
    inspecaoCodigo: 'INS-024',
    equipamentoId: '1',
    frota: 'FL-001',
    equipamento: 'Caterpillar 320 GC',
    inspetorRelator: 'Rafael Martins',
    item: 'Mangueira hidráulica',
    componente: 'Sistema hidráulico',
    tipoDefeito: 'Vazamento',
    descricao: 'Evidência registrada durante a inspeção operacional.',
    criticidade: 'CRITICA',
    responsavel: 'Marcos Lima',
    prazo: 'Hoje, 14:00',
    situacao: 'EM_TRATAMENTO',
    evidenciaOrigem: 'Foto de origem: mangueira hidráulica inspeção INS-024',
    acaoCorretiva: '',
    evidenciaPosterior: '',
    verificacaoExigida: true,
    correcaoVerificada: false,
    podeImpedirUso: true,
    encaminhadaAutoridade: false,
    historico: [
      {
        id: 'h-001',
        quando: 'Hoje, 09:42',
        ator: 'Rafael Martins',
        evento: 'Não conformidade registrada na inspeção.',
      },
    ],
  },
  {
    id: 'nc-002',
    codigo: 'NC-023',
    inspecaoCodigo: 'INS-023',
    equipamentoId: '2',
    frota: 'FL-002',
    equipamento: 'Volvo EC220D',
    inspetorRelator: 'Ana Souza',
    item: 'Lanterna traseira',
    componente: 'Iluminação',
    tipoDefeito: 'Falha de iluminação',
    descricao: 'Lanterna traseira sem funcionamento.',
    criticidade: 'ALTA',
    responsavel: 'Ana Souza',
    prazo: 'Hoje, 17:00',
    situacao: 'ATRIBUIDA',
    evidenciaOrigem: 'Foto de origem: lanterna traseira inspeção INS-023',
    acaoCorretiva: '',
    evidenciaPosterior: '',
    verificacaoExigida: false,
    correcaoVerificada: false,
    podeImpedirUso: false,
    encaminhadaAutoridade: false,
    historico: [
      {
        id: 'h-002',
        quando: 'Hoje, 08:18',
        ator: 'Rafael Martins',
        evento: 'Responsável atribuído: Ana Souza.',
      },
    ],
  },
  {
    id: 'nc-003',
    codigo: 'NC-022',
    inspecaoCodigo: 'INS-022',
    equipamentoId: '1',
    frota: 'FL-001',
    equipamento: 'Caterpillar 320 GC',
    inspetorRelator: 'Juliana Costa',
    item: 'Mangueira hidráulica',
    componente: 'Sistema hidráulico',
    tipoDefeito: 'Vazamento',
    descricao: 'Ocorrência semelhante registrada em outra inspeção.',
    criticidade: 'ALTA',
    responsavel: 'Marcos Lima',
    prazo: 'A definir',
    situacao: 'AGUARDANDO_VERIFICACAO',
    evidenciaOrigem: 'Registro de origem: inspeção INS-022',
    acaoCorretiva: 'Ação corretiva registrada.',
    evidenciaPosterior: 'Evidência posterior: registro fotográfico.',
    verificacaoExigida: true,
    correcaoVerificada: false,
    podeImpedirUso: false,
    encaminhadaAutoridade: false,
    historico: [
      {
        id: 'h-003',
        quando: 'Ontem, 16:24',
        ator: 'Marcos Lima',
        evento: 'Correção enviada para verificação.',
      },
    ],
  },
]

const chave = 'flapa-ocorrencias-v1'
function registrar(itens: NaoConformidade[]) {
  const equipamentos = servicoEquipamentos.listar()
  historicoOperacional.registrar(
    itens.map((item) => {
      const equipamento = equipamentos.find((e) => e.id === item.equipamentoId)
      return {
        id: item.id,
        entidade: 'nc',
        equipamentoId: item.equipamentoId,
        frota: item.frota,
        categoria: equipamento?.categoria ?? 'Sem categoria',
        frente: equipamento?.frenteAtual ?? 'Sem frente',
        tipo: item.tipoDefeito,
        descricao: `${item.codigo}: ${item.item}`,
        situacao: item.situacao,
        inspetor:
          item.inspetorRelator ??
          item.historico.find((h) => h.evento.includes('registrada na inspeção'))?.ator ??
          'Não informado',
        equipamento: item.equipamento,
        responsavel: item.responsavel,
        criticidade: item.criticidade,
        acaoCorretiva: item.acaoCorretiva,
        prazo: item.prazo,
        inspecaoCodigo: item.inspecaoCodigo,
        destino: `/inspecoes?aba=nao-conformidades&ocorrencia=${encodeURIComponent(item.id)}`,
      } as const
    }),
  )
}
export const ocorrenciasService = {
  listar(): NaoConformidade[] {
    const salvo = localStorage.getItem(chave)
    if (!salvo) {
      const iniciais = structuredClone(naoConformidadesIniciais)
      registrar(iniciais)
      return iniciais
    }
    const dados = JSON.parse(salvo) as NaoConformidade[]
    if (!Array.isArray(dados)) throw new Error('Não foi possível ler as ocorrências locais.')
    registrar(dados)
    return dados
  },
  salvar(itens: NaoConformidade[]) {
    this.listar()
    registrar(itens)
    localStorage.setItem(chave, JSON.stringify(itens))
  },
}
