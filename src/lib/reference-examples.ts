import type { CollectionEntry } from 'astro:content'
import ts from 'typescript'
import type { SymbolEntry } from './reference'

type Example = { title: string; href: string; collection: string }
type Document = CollectionEntry<'docs'> | CollectionEntry<'guides'>

// Match imports, not names: several packages export e.g. createClient.
// Keep authored examples in their original context, including setup steps.
export function indexExamples(entries: Document[]) {
  const examples = new Map<string, Example[]>()
  for (const entry of entries) {
    const path = '/' + entry.collection + '/' + entry.id.replace(/\/index$/, '')
    let heading = ''
    for (const match of (entry.body ?? '').matchAll(
      /^## (.+)$|^```([^\n]*)\n([\s\S]*?)^```/gm
    )) {
      if (match[1]) {
        heading = match[1].replace(/^Step \d+\. /, '')
        continue
      }
      const code = match[3] ?? ''
      if (
        !/^(ts|tsx|js|jsx|typescript|javascript)\b/.test(match[2] ?? '') ||
        !code.includes('@hulla/')
      )
        continue
      const file = ts.createSourceFile(
        'example.tsx',
        code,
        ts.ScriptTarget.Latest
      )
      const fragment = /^[A-Za-z0-9 -]+$/.test(heading)
        ? '#' + heading.trim().toLowerCase().replaceAll(' ', '-')
        : ''
      for (const node of file.statements) {
        if (
          !ts.isImportDeclaration(node) ||
          !ts.isStringLiteral(node.moduleSpecifier)
        )
          continue
        const module = node.moduleSpecifier.text
        if (!module.startsWith('@hulla/')) continue
        const clause = node.importClause
        const bindings = clause?.namedBindings
        const names =
          bindings && ts.isNamedImports(bindings)
            ? bindings.elements.map((e) => ({
                name: (e.propertyName ?? e.name).text,
                local: e.name.text,
              }))
            : []
        if (clause?.name && module === '@hulla/gittar')
          names.push({ name: 'gittar', local: clause.name.text })
        const body = code.slice(node.end)
        for (const { name, local } of names) {
          if (!body.split(/[^\w$]+/).includes(local)) continue
          const key = module + '#' + name
          const list = examples.get(key) ?? []
          if (!list.some((e) => e.href.split('#')[0] === path))
            list.push({
              title: entry.data.title,
              href: path + fragment,
              collection: entry.collection,
            })
          examples.set(key, list)
        }
      }
    }
  }
  return (entry: SymbolEntry) => {
    const matches = entry.imports.flatMap(
      (i) => examples.get(i.path.split(' ')[0] + '#' + entry.name) ?? []
    )
    return ['docs', 'guides'].flatMap((collection) =>
      matches.filter((m) => m.collection === collection).slice(0, 1)
    )
  }
}

export type Examples = ReturnType<typeof indexExamples>
