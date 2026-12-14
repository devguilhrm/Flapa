import { criarPublicacaoChecklist } from '../../modules/checklists/publicacao/application/publicar'
import { catalogoChecklistHttp } from '../../modules/checklists/publicacao/infrastructure/catalogo-http'
export const catalogoChecklist = catalogoChecklistHttp
export const publicarChecklist = criarPublicacaoChecklist(catalogoChecklistHttp)
