import { useId } from 'react'

const variantes = [
  {
    cabelo: '#3b2725',
    pele: '#ae6952',
    capacete: '#ffcd57',
    macacao: '#24547d',
    fundo: '#a3daf1',
    longo: false,
    oculos: false,
  },
  {
    cabelo: '#17233d',
    pele: '#edaf87',
    capacete: '#e3edf5',
    macacao: '#177679',
    fundo: '#aee4db',
    longo: false,
    oculos: true,
  },
  {
    cabelo: '#302145',
    pele: '#d79269',
    capacete: '#ffbd51',
    macacao: '#514275',
    fundo: '#ded0f4',
    longo: true,
    oculos: false,
  },
  {
    cabelo: '#754636',
    pele: '#f2bb95',
    capacete: '#b8dce9',
    macacao: '#315a85',
    fundo: '#c4e5f6',
    longo: true,
    oculos: true,
  },
]

export function AvatarTecnico({ identificador }: { identificador: string }) {
  const recorte = useId()
  const indice = Array.from(identificador).reduce(
    (total, letra) => (total * 31 + letra.charCodeAt(0)) >>> 0,
    0,
  )
  const desenho = variantes[indice % variantes.length]
  return (
    <svg className="equipe-avatar" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={recorte}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${recorte})`}>
        <circle cx="32" cy="32" r="32" fill={desenho.fundo} />
        {desenho.longo && (
          <path d="M17 25Q17 15 32 15Q47 15 47 28L49 53H15Z" fill={desenho.cabelo} />
        )}
        <path d="M6 66V61Q8 51 25 47H39Q56 51 58 61V66Z" fill={desenho.macacao} />
        <path d="M25 45V50L32 55L39 50V45Z" fill={desenho.pele} />
        <path d="M17 24Q32 16 47 24V35Q44 49 32 49Q20 49 17 35Z" fill={desenho.pele} />
        <path d="M17 32V24L29 23L22 29L21 34ZM47 32V24L39 23L44 30L44 34Z" fill={desenho.cabelo} />
        <path
          d="M15 24Q15 9 32 8Q49 9 49 24L54 27Q54 30 49 30H15Q10 30 10 27Z"
          fill={desenho.capacete}
        />
        <path
          d="M27 21Q27 12 30 9H34Q37 12 37 21M15 24H49"
          fill="none"
          stroke="#26374b"
          strokeOpacity=".22"
          strokeWidth="2"
        />
        <circle cx="26" cy="35" r="1.5" fill="#273147" />
        <circle cx="38" cy="35" r="1.5" fill="#273147" />
        {desenho.oculos && (
          <path
            d="M21 32H30V36Q30 40 25.5 40Q21 40 21 36ZM34 32H43V36Q43 40 38.5 40Q34 40 34 36ZM30 34H34"
            fill="none"
            stroke="#26374b"
            strokeWidth="1.2"
          />
        )}
        <path
          d="M28 42Q32 46 36 42"
          fill="none"
          stroke="#692e30"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M24 49L32 55L40 49M32 55V64M10 59H22M42 59H54"
          fill="none"
          stroke="#f2edc5"
          strokeWidth="2.1"
        />
      </g>
    </svg>
  )
}
