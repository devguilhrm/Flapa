import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const root = path.resolve(import.meta.dirname, '..')
const sourceRoot = path.join(root, 'src')
const visited = new Set()
const controls = []
const boundaries = []
const normalize = (value) => value.replace(/\s+/g, ' ').replaceAll('|', '\\|').trim()
const shorten = (value, size = 180) => normalize(value).slice(0, size)
const visibleTags = new Set([
  'button',
  'input',
  'select',
  'textarea',
  'form',
  'a',
  'Link',
  'NavLink',
  'dialog',
  'AbasDeslizantes',
  'svg',
])

function assignment(file) {
  if (file.includes('/acessos/') || file.startsWith('app/')) return 'UI002–UI003 / INT013–INT016'
  if (file.includes('/equipamentos/')) return 'UI023–UI025 / INT019–INT028'
  if (file.includes('/checklists/')) return 'UI026–UI028 / INT029–INT035, INT044–INT058'
  if (file.includes('/inspecoes/campo/')) return 'UI033–UI034 / INT055–INT058, INT091–INT099'
  if (file.includes('/inspecoes/agenda/') || file.includes('/manutencao/planejamento/'))
    return 'UI006, UI031–UI032 / INT036–INT043'
  if (file.includes('/inspecoes/')) return 'UI029–UI030 / INT044–INT068'
  if (file.includes('/radar/')) return 'UI016–UI022 / INT085–INT090'
  if (file.includes('/indicadores/')) return 'UI004–UI015 / INT082–INT084'
  if (file.includes('/configuracoes/')) return 'UI035–UI036 / INT080'
  return 'UI001–UI040 / consumidor identificado no caminho de origem'
}

function resolveImport(file, specifier) {
  if (!specifier.startsWith('.')) return null
  const target = path.resolve(path.dirname(file), specifier)
  return [
    target,
    `${target}.ts`,
    `${target}.tsx`,
    path.join(target, 'index.ts'),
    path.join(target, 'index.tsx'),
  ].find((candidate) => /\.tsx?$/.test(candidate) && fs.existsSync(candidate))
}

function inspect(file) {
  if (visited.has(file)) return
  visited.add(file)
  const text = fs.readFileSync(file, 'utf8')
  const source = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const relative = path.relative(sourceRoot, file).replaceAll(path.sep, '/')
  const position = (node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1
  function visit(node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const dependency = resolveImport(file, node.moduleSpecifier.text)
      if (dependency) inspect(dependency)
    }
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      const dependency = resolveImport(file, node.arguments[0].text)
      if (dependency) inspect(dependency)
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source)
      const attributes = node.attributes.properties.filter(ts.isJsxAttribute)
      const events = attributes.filter((attribute) =>
        /^(on[A-Z]|ao[A-Z])/.test(attribute.name.getText(source)),
      )
      if (visibleTags.has(tag) || events.length) {
        const fields = attributes.filter((attribute) =>
          /^(aria-label|name|type|value|defaultValue|checked|to|href|role|rotulo|titulo|opcoes)$/.test(
            attribute.name.getText(source),
          ),
        )
        const children =
          ts.isJsxOpeningElement(node) && ts.isJsxElement(node.parent)
            ? node.parent.children.map((child) => child.getText(source)).join(' ')
            : ''
        controls.push({
          relative,
          line: position(node),
          tag,
          fields: shorten(fields.map((field) => field.getText(source)).join('; ') || children),
          events: shorten(events.map((event) => event.getText(source)).join('; ')),
          task: assignment(relative),
        })
      }
    }
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(source)
      if (
        /requisitar(Api|PaginaApi|ArquivoApi)$|^fetch$|\.(getItem|setItem|removeItem)$/.test(callee)
      )
        boundaries.push({
          relative,
          line: position(node),
          callee,
          argument: shorten(node.arguments[0]?.getText(source) ?? ''),
          task: assignment(relative),
        })
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

inspect(path.join(sourceRoot, 'app/App.tsx'))
controls.sort(
  (left, right) => left.relative.localeCompare(right.relative) || left.line - right.line,
)
boundaries.sort(
  (left, right) => left.relative.localeCompare(right.relative) || left.line - right.line,
)
const sourceLink = (item) =>
  `[${item.relative}:${item.line}](../../frontend/src/${item.relative}#L${item.line})`
const output = [
  '# Inventário dos controles e fronteiras alcançáveis',
  '',
  'Gerado por `frontend/scripts/inventory-screens.mjs`, partindo de App.tsx e seguindo imports/exports e imports dinâmicos locais. Inclui templates de linhas repetidas, componentes compartilhados, formulários, modais e eventos de gráficos. Não inclui testes nem componentes sem caminho a partir da aplicação.',
  '',
  `Foram encontrados ${controls.length} templates de controles/eventos em ${visited.size} arquivos alcançáveis e ${boundaries.length} chamadas de fronteira. Cada template repetido mantém o mesmo ID estrutural; seus IDs de registros são dinâmicos.`,
  '',
  'Este inventário é evidência de código, não homologação. Campos/eventos dinâmicos são registrados como expressões; fluxo, perfil, fonte oficial, JSON, persistência e evidência integrada são detalhados em screen-coverage.md e contracts.md. Ausência de evento nesta tabela não prova ausência de efeito: formulários e componentes recebem callbacks por props.',
  '',
  '| ID | Proprietário/origem | Elemento | Campo, rótulo ou destino | Handler | Tarefa | Estado |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...controls.map(
    (item, index) =>
      `| CT${String(index + 1).padStart(4, '0')} | ${sourceLink(item)} | ${item.tag} | ${item.fields} | ${item.events || 'Estado/props/formulário do proprietário'} | ${item.task} | Inventariado; verificar aceite da fatia |`,
  ),
  '',
  '## Fronteiras HTTP e armazenamento',
  '',
  '| ID | Origem | Operação | Caminho/chave real ou expressão | Tarefa |',
  '| --- | --- | --- | --- | --- |',
  ...boundaries.map(
    (item, index) =>
      `| IO${String(index + 1).padStart(3, '0')} | ${sourceLink(item)} | ${item.callee} | ${item.argument} | ${item.task} |`,
  ),
  '',
].join('\n')
const destination = path.resolve(root, '../specs/005-mvp-full-integration/control-inventory.md')
fs.writeFileSync(destination, output, 'utf8')
process.stdout.write(
  `${controls.length} controles/eventos e ${boundaries.length} fronteiras inventariados.\n`,
)
