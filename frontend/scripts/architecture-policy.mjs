import path from 'node:path'
import ts from 'typescript'

function localizacao(file, root) {
  const parts = path.relative(root, file).split(path.sep)
  const camada = parts[2] === 'api' ? parts[3]?.replace(/\.tsx?$/, '') : parts[3]
  return { parts, modulo: parts[0] === 'modules' ? parts[1] : null, camada }
}

export function verificarArquivo(file, text, root) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const origem = localizacao(file, root)
  const core = origem.modulo && ['domain', 'application'].includes(origem.camada)
  const presentation = origem.camada === 'presentation' || origem.parts[0] === 'components'
  const erros = [],
    dependencias = []
  const erro = (detail) => erros.push(`${path.relative(root, file)}: ${detail}`)
  function dependency(specifier, typeOnly) {
    if (!typeOnly) dependencias.push(specifier)
    if (!specifier.startsWith('.')) {
      if (core) erro(`núcleo importa pacote externo ${specifier}`)
      return
    }
    const target = path.resolve(path.dirname(file), specifier)
    const destino = localizacao(target, root)
    const parts = destino.parts
    if (
      core &&
      (['app', 'components', 'features', 'services', 'models', 'data'].includes(parts[0]) ||
        ['presentation', 'infrastructure'].includes(destino.camada) ||
        (parts[2] === 'api' && /presentation/.test(parts[3] || '')))
    )
      erro(`núcleo depende de adaptador/apresentação: ${specifier}`)
    if (
      origem.camada === 'domain' &&
      (destino.camada === 'application' ||
        (parts[2] === 'api' && /application/.test(parts[3] || '')))
    )
      erro(`domínio depende de aplicação: ${specifier}`)
    if (origem.modulo && parts[0] === 'app' && origem.camada !== 'presentation')
      erro(`módulo depende da composição: ${specifier}`)
    if (origem.modulo && destino.modulo && origem.modulo !== destino.modulo && parts[2] !== 'api')
      erro(`acesso privado entre capacidades: ${specifier}`)
    if (origem.parts[0] === 'components' && destino.modulo && parts[2] !== 'api')
      erro(`componente compartilhado depende de fluxo privado: ${specifier}`)
    if (['features', 'services', 'models', 'data'].includes(parts[0]))
      erro(`caminho legado: ${specifier}`)
  }
  function visit(node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const bindings = node.importClause?.namedBindings || node.exportClause
      const onlyNamedTypes =
        bindings &&
        (ts.isNamedImports(bindings) || ts.isNamedExports(bindings)) &&
        bindings.elements.length > 0 &&
        bindings.elements.every((binding) => binding.isTypeOnly)
      dependency(
        node.moduleSpecifier.text,
        Boolean(node.isTypeOnly || node.importClause?.isTypeOnly || onlyNamedTypes),
      )
    }
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    )
      dependency(node.arguments[0].text, false)
    if (
      (core || presentation) &&
      ts.isIdentifier(node) &&
      ['localStorage', 'sessionStorage', 'fetch'].includes(node.text)
    )
      erro(`acesso direto a I/O: ${node.text}`)
    if (core && ts.isIdentifier(node) && ['window', 'document'].includes(node.text))
      erro(`núcleo acessa navegador: ${node.text}`)
    if (core && (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node))) erro('JSX no núcleo')
    ts.forEachChild(node, visit)
  }
  visit(source)
  return { erros, dependencias }
}

export function encontrarCiclos(graph) {
  const colors = new Map(),
    stack = [],
    cycles = []
  function visit(file) {
    colors.set(file, 1)
    stack.push(file)
    for (const target of graph.get(file) || []) {
      if (!graph.has(target)) continue
      if (colors.get(target) === 1) cycles.push([...stack.slice(stack.indexOf(target)), target])
      else if (!colors.has(target)) visit(target)
    }
    stack.pop()
    colors.set(file, 2)
  }
  for (const file of graph.keys()) if (!colors.has(file)) visit(file)
  return cycles
}
