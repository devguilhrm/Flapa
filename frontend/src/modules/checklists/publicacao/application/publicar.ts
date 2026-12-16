import type { PublicacaoChecklist, RepositorioCatalogo } from '../domain/catalogo'

export function validarPublicacaoChecklist(comando: PublicacaoChecklist) {
  if (!comando.name.trim() || comando.name.length > 120 || !comando.categoryId)
    throw new Error('Informe nome de até 120 caracteres e categoria.')
  if (!comando.groups.length || comando.groups.length > 100)
    throw new Error('Informe entre 1 e 100 grupos.')
  const codigos = new Set<string>()
  for (const grupo of comando.groups) {
    if (!grupo.title.trim() || grupo.title.length > 120 || !grupo.items.length)
      throw new Error('Cada grupo exige título de até 120 caracteres e pelo menos uma pergunta.')
    for (const item of grupo.items) {
      if (item.code.length > 40) throw new Error('Código da pergunta deve ter até 40 caracteres.')
      if (
        !item.code.trim() ||
        !item.description.trim() ||
        item.code.length > 120 ||
        item.description.length > 120
      )
        throw new Error('Informe código e descrição de até 120 caracteres em cada pergunta.')
      if (codigos.has(item.code.trim()))
        throw new Error('Os códigos das perguntas devem ser únicos.')
      if (!item.observationRequired) throw new Error('Novas versões devem exigir observação em NC.')
      if ((item.instruction?.trim().length ?? 0) > 4000)
        throw new Error('A instrução da pergunta deve ter até 4000 caracteres.')
      codigos.add(item.code.trim())
    }
  }
}
export function criarPublicacaoChecklist(repositorio: RepositorioCatalogo) {
  return async (comando: PublicacaoChecklist) => {
    validarPublicacaoChecklist(comando)
    await repositorio.publicar(comando)
  }
}
