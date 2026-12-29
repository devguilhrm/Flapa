import type { RepositorioModoChecklist } from '../domain/contratos'

const chave = 'flapa-checklist-modo-demo'

export const repositorioModoChecklistLocal: RepositorioModoChecklist = {
  ler: () => localStorage.getItem(chave) !== 'false',
  salvar: (modoLocal) => localStorage.setItem(chave, String(modoLocal)),
}
