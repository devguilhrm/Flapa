import '../styles/TratamentoCentral.css'
import { useParams } from 'react-router-dom'
import { TratamentoCentral } from '../components/TratamentoCentral'

export function NaoConformidadePagina() {
  const { id } = useParams<{ id: string }>()
  return (
    <main className="pagina-operacional pagina-tratamento-nc">
      <h1>Não conformidade</h1>
      {id && <TratamentoCentral key={id} id={id} aoAtualizar={() => undefined} />}
    </main>
  )
}
