// Adaptado do BranchedMenu do React Bits fornecido pelo usuário.
import { useEffect, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'

export type RamoMenu = {
  label: string
  children: { value: string; label: string; icon?: ReactNode }[]
}
export function BranchedMenu({
  items,
  activeValue,
  defaultOpen = [0, 1],
  onSelect,
}: {
  items: RamoMenu[]
  activeValue: string
  defaultOpen?: number[]
  onSelect?: () => void
}) {
  const [abertos, definirAbertos] = useState(() => new Set(defaultOpen))
  useEffect(() => {
    const indice = items.findIndex((item) =>
      item.children.some(
        (filho) =>
          activeValue === filho.value ||
          (filho.value !== '/' && activeValue.startsWith(filho.value + '/')),
      ),
    )
    if (indice >= 0) definirAbertos((atuais) => new Set([...atuais, indice]))
  }, [activeValue, items])
  return (
    <nav className="branched-menu" aria-label="Menu principal">
      {items.map((item, indice) => {
        const aberto = abertos.has(indice)
        const y = (linha: number) => 6 + linha * 48 + 24
        const raio = 9
        return (
          <section
            key={item.label}
            className="branched-menu__section"
            data-open={aberto || undefined}
          >
            <button
              type="button"
              className="branched-menu__head"
              aria-expanded={aberto}
              aria-controls={`menu-ramo-${indice}`}
              onClick={() =>
                definirAbertos((atuais) => {
                  const novos = new Set(atuais)
                  if (novos.has(indice)) novos.delete(indice)
                  else novos.add(indice)
                  return novos
                })
              }
            >
              {item.label}
              <svg
                aria-hidden="true"
                className="branched-menu__chevron"
                width="16"
                height="16"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="m5 8 5 5 5-5" />
              </svg>
            </button>
            <div className="branched-menu__body" id={`menu-ramo-${indice}`} inert={!aberto}>
              <div className="branched-menu__fold">
                <div className="branched-menu__tree">
                  <svg
                    className="branched-menu__lines"
                    width="32"
                    height={12 + item.children.length * 48}
                    viewBox={`0 0 32 ${12 + item.children.length * 48}`}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      className="branched-menu__base"
                      d={`M 12 0 V ${y(item.children.length - 1) - raio}`}
                    />
                    {item.children.map((filho, k) => (
                      <path
                        key={filho.value}
                        className="branched-menu__base"
                        d={`M 12 ${y(k) - raio} A ${raio} ${raio} 0 0 0 21 ${y(k)} H 28`}
                      />
                    ))}
                    {item.children.map((filho, k) => {
                      const comprimento = y(k) - raio + (Math.PI * raio) / 2 + 7
                      const ativo =
                        activeValue === filho.value ||
                        (filho.value !== '/' && activeValue.startsWith(filho.value + '/'))
                      return (
                        <path
                          key={filho.value}
                          className="branched-menu__reach"
                          d={`M 12 0 V ${y(k) - raio} A ${raio} ${raio} 0 0 0 21 ${y(k)} H 28`}
                          style={{
                            strokeDasharray: comprimento,
                            strokeDashoffset: ativo ? 0 : comprimento,
                          }}
                        />
                      )
                    })}
                  </svg>
                  {item.children.map((filho) => (
                    <NavLink
                      key={filho.value}
                      to={filho.value}
                      className="branched-menu__item"
                      tabIndex={aberto ? 0 : -1}
                      onClick={onSelect}
                    >
                      <span className="branched-menu__icon">{filho.icon}</span>
                      <span>{filho.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )
      })}
    </nav>
  )
}
