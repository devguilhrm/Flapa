export function ProgressoChecklistCompacto({
  respondidos,
  total,
  progresso,
  requisitosPendentes,
}: {
  respondidos: number
  total: number
  progresso: number
  requisitosPendentes?: number
}) {
  const pendentes = total - respondidos
  return (
    <div className="resumo-progresso-checklist">
      <div className="resumo-progresso-texto">
        <strong>
          {pendentes} {pendentes === 1 ? 'item pendente' : 'itens pendentes'}
        </strong>
        <span>
          {respondidos} de {total} respondidos · {progresso}%
          {requisitosPendentes !== undefined
            ? ` · ${requisitosPendentes} requisitos pendentes`
            : ''}
        </span>
      </div>
      <div
        className="barra-progresso-compacta"
        role="progressbar"
        aria-label="Progresso do checklist"
        aria-valuenow={progresso}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${progresso}%` }} />
      </div>
    </div>
  )
}
