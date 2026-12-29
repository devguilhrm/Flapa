import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { encontrarCiclos, verificarArquivo } from './architecture-policy.mjs'

const root = path.resolve('src')
function arquivos(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name)
    return entry.isDirectory() ? arquivos(file) : [file]
  })
}

const files = arquivos(root).filter(
  (file) => /\.tsx?$/.test(file) && !/[/\\](tests|test)[/\\]|\.test\./.test(file),
)
const graph = new Map()
const violations = []
for (const file of files) {
  const { erros, dependencias } = verificarArquivo(file, fs.readFileSync(file, 'utf8'), root)
  violations.push(...erros)
  graph.set(
    file,
    dependencias
      .map((dependency) => {
        if (!dependency.startsWith('.')) return null
        const resolved = ts.resolveModuleName(
          dependency,
          file,
          { moduleResolution: ts.ModuleResolutionKind.Bundler, resolveJsonModule: true },
          ts.sys,
        ).resolvedModule
        return resolved?.resolvedFileName ? path.resolve(resolved.resolvedFileName) : null
      })
      .filter(Boolean),
  )
}
violations.push(
  ...encontrarCiclos(graph).map(
    (cycle) => 'Ciclo de execução: ' + cycle.map((file) => path.relative(root, file)).join(' → '),
  ),
)
if (violations.length) {
  console.error([...new Set(violations)].join('\n'))
  process.exitCode = 1
} else {
  console.log(
    `${files.length} arquivos fiscalizados: núcleo, apresentação, contratos entre capacidades e ciclos de execução aprovados.`,
  )
}
