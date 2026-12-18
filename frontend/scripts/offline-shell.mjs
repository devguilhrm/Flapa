import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

// Somente arquivos públicos do build. Dados operacionais continuam no IndexedDB por contexto.
export function offlineShell() {
  return {
    name: 'flapa-offline-shell',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const files = Object.keys(bundle)
          .filter((file) => !file.endsWith('.map'))
          .sort()
        const worker = readFileSync(new URL('./offline-worker.js', import.meta.url), 'utf8')
        const version = createHash('sha256')
          .update(JSON.stringify(files) + worker)
          .digest('hex')
          .slice(0, 16)
        const manifest = JSON.stringify({ version, files })
        this.emitFile({
          type: 'asset',
          fileName: 'offline-worker.js',
          source: `const manifest=${manifest};\n${worker}`,
        })
      },
    },
  }
}
