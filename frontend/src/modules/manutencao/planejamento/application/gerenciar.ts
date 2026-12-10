import type { RepositorioOrdens } from '../domain/contratos'
import type { Mantenedor, OrdemManutencao } from '../domain/dados'
import { haSobreposicao } from '../domain/regras'
import type { AlteracaoAgenda } from '../../../inspecoes/agenda/domain/dados'

type NovaOrdem = Pick<
  OrdemManutencao,
  'mantenedorId' | 'equipamento' | 'atividade' | 'inicio' | 'fim'
>

export function criarGerenciadorOrdens(
  repositorio: RepositorioOrdens,
  mantenedores: Mantenedor[],
  exemplos: () => OrdemManutencao[],
  gerarId: () => string,
  validarAgenda: (ordem: NovaOrdem) => void = () => {},
) {
  const listar = () => {
    const locais = repositorio.listar()
    return [
      ...exemplos().filter((item) => !locais.some((local) => local.id === item.id)),
      ...locais,
    ].sort((a, b) => a.inicio.localeCompare(b.inicio))
  }
  function gravar(
    id: string,
    registro: OrdemManutencao | undefined,
  ): AlteracaoAgenda<OrdemManutencao | undefined> {
    const locais = repositorio.listar()
    const anterior = locais.find((item) => item.id === id)
    const restaurada = anterior ?? exemplos().find((item) => item.id === id)
    repositorio.salvar([
      ...locais.filter((item) => item.id !== id),
      ...(registro ? [registro] : []),
    ])
    let desfeita = false
    return {
      registro,
      desfazer() {
        if (desfeita) throw new Error('Esta alteração já foi desfeita.')
        const atuais = repositorio.listar()
        if (JSON.stringify(atuais.find((item) => item.id === id)) !== JSON.stringify(registro))
          throw new Error('Esta ordem mudou depois da ação. Atualize a agenda antes de desfazer.')
        if (restaurada) {
          if (
            haSobreposicao(
              restaurada,
              listar().filter((item) => item.id !== id),
            )
          )
            throw new Error('O horário anterior agora está ocupado. Não foi possível desfazer.')
          validarAgenda(restaurada)
        }
        repositorio.salvar([
          ...atuais.filter((item) => item.id !== id),
          ...(anterior ? [anterior] : []),
        ])
        desfeita = true
      },
    }
  }
  return {
    listar,
    reprogramar(id: string, inicio: string) {
      const ordem = listar().find((item) => item.id === id)
      if (!ordem) throw new Error('Ordem não encontrada.')
      if (
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(inicio) ||
        !Number.isFinite(Date.parse(`${inicio}Z`))
      )
        throw new Error('Informe um horário válido.')
      const duracao = Date.parse(`${ordem.fim}Z`) - Date.parse(`${ordem.inicio}Z`)
      const fim = new Date(Date.parse(`${inicio}Z`) + duracao).toISOString().slice(0, 16)
      if (inicio.slice(0, 10) !== fim.slice(0, 10))
        throw new Error('A ordem deve terminar no mesmo dia.')
      const alterada = { ...ordem, inicio, fim, origem: 'local' as const }
      if (
        haSobreposicao(
          alterada,
          listar().filter((item) => item.id !== id),
        )
      )
        throw new Error('Este mantenedor já possui uma ordem nesse intervalo.')
      validarAgenda(alterada)
      return gravar(id, alterada)
    },
    agendar(nova: NovaOrdem, id?: string) {
      const ordens = listar()
      if (id && !ordens.some((item) => item.id === id)) throw new Error('Ordem não encontrada.')
      const campos = [nova.equipamento, nova.atividade, nova.inicio, nova.fim]
      if (
        !mantenedores.some((pessoa) => pessoa.id === nova.mantenedorId) ||
        campos.some((campo) => !campo.trim())
      ) {
        throw new Error('Preencha mantenedor, equipamento, atividade e horários.')
      }
      if (
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(nova.inicio) ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(nova.fim)
      ) {
        throw new Error('Informe datas e horários válidos.')
      }
      if (nova.inicio >= nova.fim) throw new Error('O término deve ser posterior ao início.')
      if (nova.inicio.slice(0, 10) !== nova.fim.slice(0, 10))
        throw new Error('A ordem deve começar e terminar no mesmo dia.')
      if (
        haSobreposicao(
          nova,
          ordens.filter((item) => item.id !== id),
        )
      )
        throw new Error(
          'Este mantenedor já possui uma ordem nesse intervalo. Escolha outro horário ou profissional.',
        )
      validarAgenda(nova)
      const registro: OrdemManutencao = {
        ...nova,
        equipamento: nova.equipamento.trim(),
        atividade: nova.atividade.trim(),
        id: id ?? gerarId(),
        origem: 'local',
      }
      return gravar(registro.id, registro)
    },
    remover(id: string) {
      const locais = repositorio.listar()
      if (!locais.some((ordem) => ordem.id === id))
        throw new Error('Apenas ordens criadas neste dispositivo podem ser removidas.')
      return gravar(id, undefined)
    },
  }
}
