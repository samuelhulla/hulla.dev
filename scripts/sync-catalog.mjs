// Adapt the release catalog to standalone documentation pages.
// Run after ui:sync against the same checkout of hulladev/ui.
import ts from 'typescript'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
const root = path.resolve(process.env.HULLA_UI_REGISTRY ?? '../ui/generated')
const catalog = path.resolve(root, '../apps/catalog/src/components')
const native = path.resolve(root, '../apps/native-catalog/src')
const read = (file) => fs.readFileSync(file, 'utf8')
function save(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}
const registry = JSON.parse(read('src/data/generated/registry.json'))
const families = Object.keys(registry.astro)
const pascal = (id) =>
  id
    .split('-')
    .map((x) => x[0].toUpperCase() + x.slice(1))
    .join('')
// Keep the declarations for individual parts. Expand variant keys so the
// reader can see the allowed strings without chasing the local style helper.
function declarations(file, source) {
  if (!file.endsWith('.tsx') && !file.endsWith('.astro')) return ''
  const code = file.endsWith('.astro') ? (source.split('---')[1] ?? '') : source
  const tree = ts.createSourceFile(
    file,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  )
  const variants = new Map()
  const types = []
  for (const stmt of tree.statements) {
    if (ts.isVariableStatement(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        const init = decl.initializer
        if (
          !init ||
          !ts.isCallExpression(init) ||
          init.expression.getText() !== 'vn'
        )
          continue
        const object = init.arguments[0]
        if (!object || !ts.isObjectLiteralExpression(object)) continue
        const keys = object.properties
          .filter(ts.isPropertyAssignment)
          .map((item) => JSON.stringify(item.name.text))
        if (keys.length) variants.set(decl.name.getText(), keys.join(' | '))
      }
    }
    if (
      (ts.isTypeAliasDeclaration(stmt) || ts.isInterfaceDeclaration(stmt)) &&
      stmt.name.text.endsWith('Props')
    )
      types.push(stmt.getText())
  }
  return types
    .join('\n\n')
    .replace(/typeof (\$\w+)\.infer/g, (type, key) => variants.get(key) ?? type)
}

const deps = {}
for (const [platform, entries] of Object.entries(registry)) {
  for (const [id, files] of Object.entries(entries)) {
    const folder = path.join(root, platform, id)
    const packages =
      JSON.parse(read(path.join(folder, 'package.json'))).dependencies ?? {}
    const parts = new Set()
    const helpers = new Set()
    const props = {}
    const targetPackages = JSON.parse(
      read(path.join(root, platform, 'package.json'))
    ).dependencies
    for (const file of files) {
      const src = read(path.join(folder, file))
      const propsSource = declarations(file, src)
      if (propsSource) props[file] = propsSource
      for (const [, name] of src.matchAll(
        /from ['"](@[^/'"]+\/[^/'"]+|[a-z][^/'"]*)/g
      )) {
        if (
          !['react', 'solid-js', 'astro', 'react-native'].includes(name) &&
          targetPackages[name]
        )
          packages[name] ??= targetPackages[name]
      }
      for (const [, dep] of src.matchAll(/from ['"]\.\.\/([^/'"]+)/g))
        if (entries[dep] && dep !== id) parts.add(dep)
      for (const [, name] of src.matchAll(/from ['"]@\/lib\/([^'"]+)/g))
        helpers.add(name)
      if (platform === 'react-native')
        save('catalog/native/' + id + '/' + file, src)
    }
    deps[id] ??= {}
    deps[id][platform] = {
      parts: [...parts].sort(),
      helpers: [...helpers].sort(),
      packages,
      props,
    }
  }
}
save('src/data/generated/component-deps.json', JSON.stringify(deps))
for (const file of fs.readdirSync(root + '/react-native/lib'))
  save('catalog/native/lib/' + file, read(root + '/react-native/lib/' + file))
save(
  'catalog/platform/pickDocument.ts',
  read(native + '/platform/pickDocument.ts')
)
save(
  'catalog/Frame.tsx',
  read(catalog + '/previews/native/NativePreviewFrame.tsx').replace(
    '../../../../../../generated/react-native',
    './native'
  )
)
let nativeEntry = ''
for (const id in registry['react-native']) {
  const name = pascal(id)
  save(
    'catalog/examples/' + name + '.tsx',
    read(native + '/examples/' + name + 'Example.tsx').replaceAll(
      '../../../../generated/react-native',
      '../native'
    )
  )
  nativeEntry +=
    'export {default as ' + name + "} from './examples/" + name + "'\n"
}
save('catalog/examples.ts', nativeEntry)
const adapt = (src) =>
  src.replaceAll('@/ui/lib/', '@/lib/').replaceAll('@/ui/', '@/components/')
for (const id of families) {
  if (id.startsWith('code-highlighter')) continue
  const name = pascal(id)
  const full = read(catalog + '/catalog/' + name + 'Catalog.astro')
  const behavior = full.slice(full.lastIndexOf('</section>') + 10)
  const preview = read(catalog + '/previews/' + name + 'Preview.astro')
  const source = adapt(preview + '\n' + behavior)
    .replace(/^import manifest .*$/gm, '')
    .replace(/^const \w+ = manifest\..*$/gm, '')
    .replace(/<dl slot="facts"[\s\S]*?<\/dl>/g, '')
    .replace(/href="#([a-z-]+)"/g, (_, slug) =>
      families.includes(slug) && slug !== id
        ? 'href="/docs/ui/components/' + slug + '"'
        : 'href="#examples"'
    )
    .replace('<Badge variant="outline"', '<Badge variant="neutral"')
    .replace('  readOnly', '  readonly')
    .replace('name="office" defaultValue="prague"', 'name="office"')
    .replace(/\bTrash2\b/g, 'Trash')
    .replace(/\bBuilding2\b/g, 'Building')
    .replace(
      /^---/,
      id === 'dialog'
        ? '---\nimport DialogOverlays from "./DialogOverlays.astro"'
        : '---'
    )
    .replaceAll('/avatar-sora.svg', '/catalog-sora.svg')
  save('src/components/docs/catalog/' + id + '.astro', source)
}
save(
  'src/components/docs/catalog/DialogOverlays.astro',
  adapt(read(catalog + '/previews/DialogOverlays.astro')).replace(
    /href="#(approvals|settings|history)"/g,
    'href="#active"'
  )
)
save('public/catalog-sora.svg', read(catalog + '/../../public/avatar-sora.svg'))
