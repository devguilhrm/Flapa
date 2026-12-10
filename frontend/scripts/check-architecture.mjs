import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const root = path.resolve('src/modules')
const violations = []
function scan(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      scan(file)
      continue
    }
    if (!/\.tsx?$/.test(file)) continue
    const relative = path.relative(root, file).replaceAll('\\', '/')
    const layer = relative.split('/')[2]
    if (!['domain', 'application'].includes(layer)) continue
    const source = ts.createSourceFile(
      file,
      fs.readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    )
    function visit(node) {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        const specifier = node.moduleSpecifier
        if (specifier && ts.isStringLiteral(specifier)) {
          const target = path.resolve(path.dirname(file), specifier.text).replaceAll('\\', '/')
          if (
            !specifier.text.startsWith('.') ||
            /\/(infrastructure|presentation|app|services|features)\//.test(target) ||
            (layer === 'domain' && /\/application\//.test(target))
          ) {
            violations.push(`${relative}: dependência proibida ${specifier.text}`)
          }
        }
      }
      if (
        ts.isIdentifier(node) &&
        ['window', 'document', 'localStorage', 'sessionStorage', 'fetch'].includes(node.text)
      ) {
        violations.push(`${relative}: acesso ao navegador ${node.text}`)
      }
      if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node))
        violations.push(`${relative}: JSX no núcleo`)
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
}
scan(root)
if (violations.length) {
  console.error([...new Set(violations)].join('\n'))
  process.exitCode = 1
} else {
  console.log('Domínio e aplicação sem React, adaptadores ou acesso direto ao navegador.')
}
