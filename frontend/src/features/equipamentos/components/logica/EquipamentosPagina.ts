import template from '../pages/EquipamentosPagina.html?raw'
import type { Equipamento } from '../../../../modules/equipamentos/cadastro/domain/dados'
import { cadastroEquipamentos as servicoEquipamentos } from '../../../../app/composicao'
import { validarEquipamento } from '../../../../modules/equipamentos/cadastro/domain/regras'

const vazio: Omit<Equipamento, 'id'> = {
  frota: '',
  patrimonio: '',
  placa: '',
  numeroSerie: '',
  fabricante: '',
  modelo: '',
  categoria: '',
  frenteAtual: '',
  ativo: true,
}

export class EquipamentosPaginaController {
  private equipamentos = servicoEquipamentos.listar()
  private busca = ''
  private situacao: 'todos' | 'ativos' | 'inativos' = 'todos'
  private selecionado?: string
  private editando?: string | null
  private rascunho: Omit<Equipamento, 'id'> = { ...vazio }
  private erro = ''
  private aviso = ''
  private raiz!: HTMLElement

  montar(container: HTMLElement) {
    container.innerHTML = template
    this.raiz = container.querySelector('main')!
    this.raiz.addEventListener('click', (e) => this.clique(e))
    this.raiz.addEventListener('input', (e) => this.entrada(e))
    this.raiz.addEventListener('change', (e) => this.entrada(e))
    this.raiz.addEventListener('submit', (e) => this.salvar(e))
    this.render()
  }
  desmontar() {
    this.raiz?.replaceWith(this.raiz.cloneNode(true))
  }
  private visiveis() {
    return servicoEquipamentos
      .buscar(this.busca)
      .filter((x) => this.situacao === 'todos' || x.ativo === (this.situacao === 'ativos'))
  }
  private esc(s: unknown) {
    return String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
    )
  }
  private render() {
    const vis = this.visiveis(),
      ativos = this.equipamentos.filter((x) => x.ativo).length
    this.raiz.querySelector('#total-cadastrados')!.textContent = String(this.equipamentos.length)
    this.raiz.querySelector('#total-ativos')!.textContent = String(ativos)
    this.raiz.querySelector('#total-inativos')!.textContent = String(
      this.equipamentos.length - ativos,
    )
    this.raiz.querySelector('#quantidade-resultados')!.textContent =
      `${vis.length} resultado${vis.length === 1 ? '' : 's'}`
    this.raiz.querySelector('#linhas-equipamentos')!.innerHTML = vis
      .map(
        (x) =>
          `<tr class="${x.id === this.selecionado ? 'linha-selecionada' : ''}"><td class="code" data-label="Frota"><span class="identidade-frota">${this.esc(x.frota)}</span></td><td data-label="Equipamento"><strong>${this.esc(x.fabricante)} ${this.esc(x.modelo)}</strong><small>${this.esc(x.categoria)}</small></td><td data-label="Identificação">${this.esc(x.placa || x.patrimonio || 'Não informado')}</td><td data-label="Frente">${this.esc(x.frenteAtual || 'Não atribuída')}</td><td data-label="Situação"><span class="selo-situacao ${x.ativo ? 'ativo' : 'inativo'}">${x.ativo ? 'Ativo' : 'Inativo'}</span></td><td><button class="botao-linha" data-action="selecionar" data-id="${this.esc(x.id)}" aria-label="Abrir ${this.esc(x.frota)}">›</button></td></tr>`,
      )
      .join('')
    const empty = this.raiz.querySelector('#lista-vazia') as HTMLElement
    empty.hidden = vis.length !== 0
    const item = this.equipamentos.find((x) => x.id === this.selecionado)
    this.raiz.querySelector('#detalhes-container')!.innerHTML = item
      ? `<aside class="panel detalhe-equipamento" aria-label="Cadastro de ${this.esc(item.frota)}"><div class="cabecalho-detalhe"><div><p class="eyebrow">EQUIPAMENTO</p><h2 class="identidade-frota">${this.esc(item.frota)}</h2><p>${this.esc(item.fabricante)} ${this.esc(item.modelo)}</p></div><button class="square-button" data-action="fechar-detalhes" aria-label="Fechar detalhes">×</button></div><div class="campos-detalhe">${[
          ['Categoria', item.categoria],
          ['Patrimônio', item.patrimonio],
          ['Placa', item.placa],
          ['Número de série', item.numeroSerie],
          ['Frente atual', item.frenteAtual],
          ['Situação cadastral', item.ativo ? 'Ativo' : 'Inativo'],
        ]
          .map(
            ([a, b]) =>
              `<div><small>${a}</small><strong>${this.esc(b || 'Não informado')}</strong></div>`,
          )
          .join(
            '',
          )}</div><p class="aviso-detalhe">A situação cadastral não representa liberação automática para operação.</p><button class="button primary" data-action="editar" data-id="${this.esc(item.id)}">Editar cadastro</button></aside>`
      : ''
    this.raiz.querySelector('#aviso-container')!.innerHTML = this.aviso
      ? `<div class="notice" role="status">${this.esc(this.aviso)}<button data-action="fechar-aviso" aria-label="Fechar aviso">×</button></div>`
      : ''
    this.renderModal()
  }
  private renderModal() {
    if (this.editando === undefined) {
      this.raiz.querySelector('#modal-container')!.innerHTML = ''
      return
    }
    const r = this.rascunho
    this.raiz.querySelector('#modal-container')!.innerHTML =
      `<div class="fundo-modal"><section class="modal-equipamento" role="dialog" aria-modal="true" aria-labelledby="titulo-formulario-equipamento"><div class="cabecalho-modal"><div><p class="eyebrow">CADASTRO</p><h2 id="titulo-formulario-equipamento">${this.editando ? 'Editar equipamento' : 'Novo equipamento'}</h2></div><button class="square-button" data-action="cancelar" aria-label="Fechar formulário">×</button></div><form><div class="grade-formulario">${this.campo('frota', 'Frota *', r.frota, true, 50)}${this.campo('patrimonio', 'Patrimônio', r.patrimonio, false, 60)}${this.campo('placa', 'Placa', r.placa, false, 10)}${this.campo('numeroSerie', 'Número de série', r.numeroSerie, false, 100)}<label>Categoria *<select name="categoria" required><option value="">Selecione</option>${['Escavadeira', 'Carregadeira', 'Caminhão'].map((c) => `<option ${r.categoria === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>${this.campo('fabricante', 'Fabricante *', r.fabricante, true, 120)}${this.campo('modelo', 'Modelo *', r.modelo, true, 120)}${this.campo('frenteAtual', 'Frente atual', r.frenteAtual, false, 160)}<label>Situação cadastral<select name="ativo"><option value="true" ${r.ativo ? 'selected' : ''}>Ativo</option><option value="false" ${!r.ativo ? 'selected' : ''}>Inativo</option></select></label></div>${this.erro ? `<p class="erro-formulario" role="alert">${this.esc(this.erro)}</p>` : ''}<div class="acoes-formulario"><button type="button" class="button secondary" data-action="cancelar">Cancelar</button><button type="submit" class="button primary">Salvar equipamento</button></div></form></section></div>`
  }
  private campo(
    nome: string,
    label: string,
    valor: string | null | undefined,
    required: boolean,
    max: number,
  ) {
    return `<label>${label}<input name="${nome}" ${required ? 'required' : ''} maxlength="${max}" value="${this.esc(valor)}"></label>`
  }
  private clique(e: Event) {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')
    if (!b) return
    const ac = b.dataset.action,
      id = b.dataset.id
    if (ac === 'novo') this.abrir(null)
    if (ac === 'selecionar') this.selecionado = id
    if (ac === 'editar') this.abrir(id ?? null)
    if (ac === 'fechar-detalhes') this.selecionado = undefined
    if (ac === 'cancelar') this.editando = undefined
    if (ac === 'fechar-aviso') this.aviso = ''
    this.render()
  }
  private entrada(e: Event) {
    const el = e.target as HTMLInputElement | HTMLSelectElement
    if (el.id === 'busca') {
      this.busca = el.value
      this.render()
      const novo = this.raiz.querySelector<HTMLInputElement>('#busca')
      novo?.focus()
      novo?.setSelectionRange(this.busca.length, this.busca.length)
    } else if (el.id === 'situacao') {
      this.situacao = el.value as any
      this.render()
    } else if (el.name && this.editando !== undefined) {
      const campo = el.name as keyof typeof vazio
      ;(this.rascunho as any)[campo] =
        el.name === 'ativo'
          ? el.value === 'true'
          : el.name === 'placa'
            ? el.value.toUpperCase()
            : el.value
      this.erro = ''
    }
  }
  private abrir(id: string | null) {
    const item = id ? this.equipamentos.find((x) => x.id === id) : undefined
    this.editando = id
    this.rascunho = item ? { ...item } : { ...vazio }
    this.erro = ''
    this.render()
  }
  private salvar(e: Event) {
    e.preventDefault()
    const obrig = [
      this.rascunho.frota,
      this.rascunho.fabricante,
      this.rascunho.modelo,
      this.rascunho.categoria,
    ]
    if (obrig.some((x) => !x.trim())) {
      this.erro = 'Preencha frota, fabricante, modelo e categoria.'
      this.render()
      return
    }
    const item: Equipamento = {
      ...this.rascunho,
      id: this.editando ?? crypto.randomUUID(),
      frota: this.rascunho.frota.trim(),
      fabricante: this.rascunho.fabricante.trim(),
      modelo: this.rascunho.modelo.trim(),
      categoria: this.rascunho.categoria.trim(),
    }
    const erro = validarEquipamento(item, this.equipamentos)
    if (erro) {
      this.erro = erro
      this.render()
      return
    }
    const edit = Boolean(this.editando)
    if (edit) servicoEquipamentos.atualizar(this.editando!, item)
    else servicoEquipamentos.cadastrar(item)
    this.equipamentos = servicoEquipamentos.listar()
    this.selecionado = item.id
    this.editando = undefined
    this.aviso = edit ? 'Cadastro atualizado.' : 'Equipamento cadastrado.'
    this.render()
  }
}
