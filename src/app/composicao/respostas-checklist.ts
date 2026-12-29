import { criarEditorRespostas } from '../../modules/checklists/preenchimento/application/responder'
export const editorRespostas = criarEditorRespostas(
  () => new Date(),
  () => crypto.randomUUID(),
)
