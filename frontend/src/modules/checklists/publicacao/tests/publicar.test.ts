import { expect, it, vi } from 'vitest'
import { criarPublicacaoChecklist } from '../application/publicar'
import type { PublicacaoChecklist, RepositorioCatalogo } from '../domain/catalogo'

function comando(): PublicacaoChecklist {
  return {
    modelId: 'modelo',
    versionId: 'versao',
    categoryId: 'categoria',
    name: 'Rotina',
    groups: [
      {
        id: 'grupo',
        title: 'Geral',
        items: [
          {
            id: 'item',
            code: '01',
            description: 'Freio',
            required: true,
            allowsNotApplicable: false,
            observationRequired: true,
            evidenceRequired: true,
          },
        ],
      },
    ],
  }
}
it('recusa código maior que a capacidade de 40 caracteres antes de enviar', async () => {
  const publicar = vi.fn()
  const dados = comando()
  dados.groups[0].items[0].code = 'a'.repeat(41)
  const repo = { publicar } as unknown as RepositorioCatalogo
  await expect(criarPublicacaoChecklist(repo)(dados)).rejects.toThrow('40 caracteres')
  expect(publicar).not.toHaveBeenCalled()
})
it('recusa códigos repetidos entre grupos', async () => {
  const publicar = vi.fn()
  const dados = comando()
  dados.groups.push({ ...dados.groups[0], id: 'outro-grupo' })
  await expect(
    criarPublicacaoChecklist({ publicar } as unknown as RepositorioCatalogo)(dados),
  ).rejects.toThrow('únicos')
  expect(publicar).not.toHaveBeenCalled()
})

it('recusa nova publicação que desativa observação em NC', async () => {
  const publicar = vi.fn()
  const dados = comando()
  dados.groups[0].items[0].observationRequired = false
  await expect(
    criarPublicacaoChecklist({ publicar } as unknown as RepositorioCatalogo)(dados),
  ).rejects.toThrow('observação em NC')
  expect(publicar).not.toHaveBeenCalled()
})
