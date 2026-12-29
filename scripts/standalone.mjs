// A second in-memory build folds the lazy scene, local fonts and static views
// into the HTML. The normal Vite build keeps these files separately cacheable.
import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const result = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    copyPublicDir: false,
    assetsInlineLimit: 1_000_000,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const files = result.output
const js = files.find((file) => file.type === 'chunk' && file.isEntry)
const styles = files
  .filter((file) => file.fileName.endsWith('.css'))
  .map((file) => file.source)
  .join('\n')
if (!js || !styles || js.imports.length || js.dynamicImports.length)
  throw Error('Expected one self-contained app bundle')
const notices = await Promise.all(
  ['three', 'three/examples/fonts', '@fontsource-variable/inter', '@fontsource/ibm-plex-mono'].map(
    async (name) => {
      const license = await readFile('node_modules/' + name + '/LICENSE', 'utf8')
      return name + '\n\n' + license
    },
  ),
)
const credits = notices.join('\n\n')
const icon = await readFile('public/hatch.svg', 'base64')
const html = (await readFile('index.html', 'utf8'))
  .replace('/hatch.svg', 'data:image/svg+xml;base64,' + icon)
  .replace('</head>', () => '<style>' + styles + '</style></head>')
  .replace(
    /<script\b[^>]*src="\/src\/main\.ts"[^>]*><\/script>/,
    () =>
      '<script type="text/plain" id="licenses">' +
      credits +
      '</script>\n' +
      '<script type="module">' +
      js.code.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
if (html.includes('/src/main.ts') || !html.includes('id="licenses"'))
  throw Error('Missing application entry')
await mkdir('dist', { recursive: true })
await writeFile('dist/NOTICE.txt', credits)
await writeFile('dist/Supply-Chain-Weekly.html', html)
console.log(
  'Wrote dist/Supply-Chain-Weekly.html (' + (Buffer.byteLength(html) / 1e6).toFixed(2) + ' MB)',
)
