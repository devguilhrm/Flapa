import type { Perfil } from '../modules/acessos/sessao/domain/sessao'

// A mesma política alimenta o menu e a proteção das rotas.
export const navegacao = [
  {
    rotulo: 'Notificações',
    caminho: '/notificacoes',
    icone: 'sino',
    perfis: ['administrador', 'tecnico'],
  },
  { rotulo: 'Visão geral', caminho: '/', icone: 'home', perfis: ['administrador'] },
  {
    rotulo: 'Ordens de serviço',
    caminho: '/inspecoes',
    icone: 'inspecoes',
    perfis: ['administrador'],
  },
  { rotulo: 'Inspeções', caminho: '/inspecoes', icone: 'inspecoes', perfis: ['tecnico'] },
  { rotulo: 'Inspeção de campo', caminho: '/inspecao-campo', icone: 'campo', perfis: ['tecnico'] },
  { rotulo: 'Checklist', caminho: '/checklist', icone: 'checklist', perfis: ['administrador'] },
  {
    rotulo: 'Publicar checklist',
    caminho: '/checklists/catalogo',
    icone: 'checklist',
    perfis: ['administrador', 'tecnico'],
  },
  {
    rotulo: 'Equipamentos',
    caminho: '/equipamentos',
    icone: 'equipamentos',
    perfis: ['administrador'],
  },
  {
    rotulo: 'Radar de métricas',
    caminho: '/radar-metricas',
    icone: 'manutencao',
    perfis: ['administrador'],
  },
  {
    rotulo: 'Configurações',
    caminho: '/configuracoes',
    icone: 'configuracoes',
    perfis: ['administrador', 'tecnico'],
  },
] as const

export function destinoInicial(perfil: Perfil) {
  return perfil === 'administrador' ? '/' : '/inspecao-campo'
}

export function navegacaoDoPerfil(perfil: Perfil) {
  return navegacao.filter((item) => (item.perfis as readonly Perfil[]).includes(perfil))
}
