import { useRef, type ReactNode } from 'react'
import { Delete02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Icone } from '../../../../../components/Icone'
import SwipeRow from '../../../../../components/interaction/SwipeRow'
import '../styles/RegistroDeslizavel.css'

export function RegistroDeslizavel({
  codigo,
  tratamento = false,
  aoRemover,
  children,
}: {
  codigo: string
  tratamento?: boolean
  aoRemover: () => void
  children: ReactNode
}) {
  const raiz = useRef<HTMLDivElement>(null)
  function abrir() {
    const botao = raiz.current?.querySelector<HTMLButtonElement>(
      tratamento ? '.botao-detalhes-nc' : '.botao-mais-detalhes',
    )
    if (botao?.getAttribute('aria-expanded') === 'false') botao.click()
    botao?.focus({ preventScroll: true })
  }
  return (
    <div className="registro-deslizavel" ref={raiz}>
      <SwipeRow
        className="registro-swipe"
        label={`Ações de ${codigo}`}
        actions={[
          {
            id: tratamento ? 'tratar' : 'detalhes',
            label: tratamento ? `Tratar ${codigo}` : `Ver detalhes de ${codigo}`,
            icon: <Icone nome={tratamento ? 'manutencao' : 'info'} tamanho={20} />,
            onSelect: abrir,
          },
          {
            id: 'remover',
            label: `Ocultar ${codigo} nesta sessão`,
            icon: <HugeiconsIcon icon={Delete02Icon} size={20} />,
            color: '#b83f53',
            onSelect: aoRemover,
          },
        ]}
        fullSwipe={false}
        actionWidth={88}
        actionColor="#2d6193"
        rowColor="var(--flapa-superficie)"
        textColor="var(--flapa-texto)"
        radius={16}
        haptic={false}
      >
        {children}
      </SwipeRow>
    </div>
  )
}
