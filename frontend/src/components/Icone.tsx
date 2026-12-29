import type { ReactNode } from 'react'

export type NomeIcone =
  | 'home'
  | 'inspecoes'
  | 'campo'
  | 'checklist'
  | 'equipamentos'
  | 'manutencao'
  | 'configuracoes'
  | 'busca'
  | 'filtros'
  | 'mais'
  | 'seta'
  | 'usuario'
  | 'aviso'
  | 'info'
  | 'sino'
  | 'calendario'
  | 'escavadeira'
  | 'caminhao'
  | 'carregadeira'
  | 'expandir'
  | 'recolher'
  | 'relogio'
  | 'cancelar'
  | 'grafico'

const desenhos: Record<NomeIcone, ReactNode> = {
  grafico: <path d="M3 3v18h18M7 15l4-5 4 3 5-7M16 6h4v4" />,
  home: (
    <>
      <path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z" />
    </>
  ),
  inspecoes: (
    <>
      <path d="M9 4H5v17h14V4h-4M9 3h6v4H9zM8 12l2 2 5-5M8 18h8" />
    </>
  ),
  campo: (
    <>
      <rect x="6" y="2" width="12" height="20" rx="2" />
      <path d="M10 18h4M9 9l2 2 4-4" />
    </>
  ),
  checklist: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="m6 8 1 1 2-2m-3 7 1 1 2-2M12 8h5m-5 6h5" />
    </>
  ),
  equipamentos: (
    <>
      <path d="M3 20h18M5 17V8h7v9M8 8V4h9v13M8 12h1m5-4h1m-1 4h1M7 20v-3h12v3" />
    </>
  ),
  manutencao: (
    <>
      <path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6M7 15l2 2 4-4" />
    </>
  ),
  configuracoes: (
    <>
      <path d="m9 3-1 3-3 1 1 3-2 2 2 2-1 3 3 1 1 3h6l1-3 3-1-1-3 2-2-2-2 1-3-3-1-1-3z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  busca: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="m15 15 5 5" />
    </>
  ),
  filtros: (
    <>
      <path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11" />
      <circle cx="10" cy="6" r="2" />
      <circle cx="16" cy="12" r="2" />
      <circle cx="8" cy="18" r="2" />
    </>
  ),
  mais: <path d="M12 5v14M5 12h14" />,
  relogio: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  cancelar: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6m0-6-6 6" />
    </>
  ),
  expandir: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />,
  recolher: <path d="M3 8h5V3m8 0v5h5M8 21v-5H3m18 0h-5v5" />,
  seta: <path d="M4 12h16m-6-6 6 6-6 6" />,
  usuario: (
    <>
      <circle cx="12" cy="7" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
  aviso: (
    <>
      <path d="m12 3 10 18H2zM12 9v5m0 3v.1" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6m0-10v.1" />
    </>
  ),
  sino: (
    <>
      <path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zM10 21h4" />
    </>
  ),
  calendario: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4m10-4v4M3 10h18m-11 5h4m-2-2v4" />
    </>
  ),
  escavadeira: (
    <>
      <rect x="2" y="18" width="15" height="4" rx="2" />
      <path d="M4 18v-5h7l3 5M6 13V8h5l2 5M11 8l6-5 3 1 2 12-3 1-2-10-4 5M19 17l3-1 1 4h-5zM5 20h8" />
    </>
  ),
  caminhao: (
    <>
      <path d="M2 6h13v12H2zM15 10h4l4 5v3h-8M17 11v4h5" />
      <circle cx="6" cy="19" r="2" />
      <circle cx="19" cy="19" r="2" />
    </>
  ),
  carregadeira: (
    <>
      <circle cx="7" cy="18" r="4" />
      <circle cx="19" cy="19" r="3" />
      <path d="M2 14h12l3 4M6 13V6h7l3 8M10 6v7M2 8h4M16 14l4-2 2 4h2v4h-3M7 17v2" />
    </>
  ),
}

export function Icone({ nome, tamanho = 20 }: { nome: NomeIcone; tamanho?: number }) {
  return (
    <svg
      className="icone-sistema"
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {desenhos[nome]}
    </svg>
  )
}

export function IconeEquipamento({ categoria }: { categoria?: string }) {
  const nome = categoria?.toLocaleLowerCase('pt-BR') ?? ''
  return (
    <Icone
      nome={
        nome.includes('caminh')
          ? 'caminhao'
          : nome.includes('carreg')
            ? 'carregadeira'
            : nome.includes('escav')
              ? 'escavadeira'
              : 'equipamentos'
      }
      tamanho={32}
    />
  )
}
