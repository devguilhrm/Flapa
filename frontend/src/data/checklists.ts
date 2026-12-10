import type { ModeloChecklist } from '../models/checklistsModel'

// Perguntas demonstrativas; os critérios técnicos devem ser validados pela organização responsável.
function criarGrupoDemo(id: string, titulo: string) {
  return {
    id,
    titulo,
    itens: [
      {
        id: `${id}-item-demo`,
        grupo_id: id,
        codigo: `${id.toUpperCase()}-DEMO`,
        descricao: `Verificação de ${titulo.toLocaleLowerCase('pt-BR')}`,
        instrucao: 'Confira os componentes conforme o procedimento do equipamento.',
        obrigatorio: true,
        permiteNa: true,
        exigeObservacaoNc: true,
        exigeEvidenciaNc: false,
      },
    ],
  }
}

function criarGruposDemo(prefixo: string) {
  return [
    criarGrupoDemo(`${prefixo}-pneus-rodas`, 'Pneus e rodas'),
    criarGrupoDemo(`${prefixo}-iluminacao`, 'Iluminação'),
    criarGrupoDemo(`${prefixo}-seguranca`, 'Segurança'),
    criarGrupoDemo(`${prefixo}-hidraulica`, 'Sistemas hidráulicos'),
    criarGrupoDemo(`${prefixo}-mecanica`, 'Sistemas mecânicos'),
    criarGrupoDemo(`${prefixo}-eletrica`, 'Sistemas elétricos'),
  ]
}

export const modelosChecklist: ModeloChecklist[] = [
  {
    id: 'checklist-escavadeira',
    nome: 'Inspeção geral de escavadeira',
    tipo: 'Inspeção operacional',
    categoria: 'Escavadeira',
    versao: 1,
    status: 'PUBLICADO',
    grupos: criarGruposDemo('escavadeira'),
  },
  {
    id: 'checklist-carregadeira',
    nome: 'Inspeção geral de carregadeira',
    tipo: 'Inspeção operacional',
    categoria: 'Carregadeira',
    versao: 1,
    status: 'PUBLICADO',
    grupos: criarGruposDemo('carregadeira'),
  },
]
