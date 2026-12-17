import data from '../data/generated/reference.json'
import { topics, type Topic } from '../data/reference-topics'
import type { ReferenceEntry, ReferenceModule } from './reference-types'

export type ReferenceKind = keyof typeof data
export const kinds = Object.keys(data) as ReferenceKind[]
export const referenceTitle = (kind: ReferenceKind) =>
  kind === 'cli' ? 'Command reference' : 'API reference'
const slugFor = (path: string) =>
  path
    .replace(' (browser)', '-browser-condition')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
const compact = (path: string) =>
  path.replace('@hulla/', '').replace(' (browser)', '-browser')
function prepare(path: string, item: ReferenceEntry) {
  const moduleId = slugFor(path)
  const id = moduleId + '-' + item.name.replaceAll(' ', '-')
  const name = item.name === 'default' ? 'gittar' : item.name
  const clause =
    item.name === 'default'
      ? name
      : (item.kind === 'type' ? 'type ' : '') + '{ ' + name + ' }'
  const statement =
    item.kind === 'command'
      ? ''
      : 'import ' + clause + " from '" + path.split(' ')[0] + "'"
  const [summary = '', ...parts] = item.doc.split(/(?:^|\n\n)(?=@[a-zA-Z]+\s)/)
  const tags = parts.map((part) => {
    const i = part.indexOf(' ')
    const label = part.slice(1, i)
    const text = part.slice(i + 1).trim()
    return { label, text }
  })
  const usage =
    item.kind === 'command'
      ? item.declaration.split('\n')[0]!.replace(/^Usage: /, '')
      : ''
  const help = item.declaration.split('\n\n')[1] ?? ''
  return {
    ...item,
    id,
    name,
    statement,
    path,
    moduleId,
    summary: usage && !/^\w+:/.test(help) ? help : summary.trim(),
    tags,
    usage,
    imports: [{ path, id, moduleId, statement }],
  }
}
type Prepared = ReturnType<typeof prepare>
export type SymbolEntry = Prepared & { href: string; category: string }
// Put the usual entry point first, including in the topic preview.
const primary = new Set([
  'defineContract',
  'createClient',
  'defineErrors',
  'toAPIProblem',
  'style',
  'parseRepository',
  'result',
  'defineSchema',
  'implement',
  'connect',
])
function assemble(kind: ReferenceKind) {
  const modules: ReferenceModule[] = data[kind]
  const entries = modules.flatMap(({ path, entries }) =>
    entries.map((e) => prepare(path, e))
  )
  const remaining = new Set(entries)
  const pages = topics[kind].map((topic: Topic) => {
    const href = `/docs/${kind}/exports/${topic.slug}` as const
    const symbols: SymbolEntry[] = []
    for (const entry of remaining) {
      if (
        !topic.paths.includes(compact(entry.path)) ||
        (topic.names && !topic.names.test(entry.name))
      )
        continue
      const existing = symbols.find(
        (e) =>
          e.source &&
          e.source === entry.source &&
          e.line === entry.line &&
          e.name === entry.name &&
          e.declaration === entry.declaration &&
          e.doc === entry.doc
      )
      if (existing) existing.imports.push(...entry.imports)
      else
        symbols.push({
          ...entry,
          category: topic.title,
          href: href + '#' + entry.id,
        })
      remaining.delete(entry)
    }
    if (!symbols.length) throw Error('Empty reference topic ' + href)
    symbols.sort(
      (a, b) =>
        Number(a.kind === 'type') - Number(b.kind === 'type') ||
        Number(primary.has(b.name)) - Number(primary.has(a.name)) ||
        topic.paths.indexOf(compact(a.path)) -
          topic.paths.indexOf(compact(b.path))
    )
    const count = symbols.reduce((sum, e) => sum + e.imports.length, 0)
    const paths = [
      ...new Set(symbols.flatMap((s) => s.imports.map((i) => i.path))),
    ]
    const description =
      kind === 'cli'
        ? symbols.map((s) => s.name).join(' · ')
        : paths.join(' · ')
    return {
      kind,
      group: topic.group,
      slug: topic.slug,
      title: topic.title,
      href,
      symbols,
      paths,
      description,
      count,
    }
  })
  if (remaining.size)
    throw Error(
      'Uncategorized reference: ' +
        [...remaining].map((e) => e.path + ':' + e.name).join(', ')
    )
  const groups = [...new Set(pages.map((t) => t.group))].map((group) => ({
    group,
    pages: pages.filter((t) => t.group === group),
  }))
  const all = pages.flatMap((t) => t.symbols)
  const targets = new Map<string, string>()
  for (const entry of all) {
    for (const { id, moduleId } of entry.imports) {
      if (targets.has(id)) throw Error('Duplicate export id: ' + id)
      targets.set(id, entry.href)
      if (!targets.has(moduleId)) targets.set(moduleId, entry.href)
    }
  }
  const bySource = new Map<string, SymbolEntry[]>()
  const usages = new Map<string, SymbolEntry[]>()
  for (const entry of all) {
    const key = entry.source + '#' + entry.line + '#' + entry.name
    const list = bySource.get(key) ?? []
    list.push(entry)
    bySource.set(key, list)
    for (const ref of new Set(Object.values(entry.links ?? {}))) {
      if (!ref) continue
      const uses = usages.get(ref) ?? []
      uses.push(entry)
      usages.set(ref, uses)
    }
  }
  return {
    groups,
    pages,
    all,
    targets,
    total: entries.length,
    bySource,
    usages,
  }
}
export type ReferencePage = ReturnType<typeof assemble>['pages'][number]
const cache = new Map<ReferenceKind, ReturnType<typeof assemble>>()
export function reference(kind: ReferenceKind) {
  if (!cache.has(kind)) cache.set(kind, assemble(kind))
  return cache.get(kind)!
}
export function lookup(name: string, entry: SymbolEntry, kind: ReferenceKind) {
  if (entry.name === name) return
  const key = entry.links?.[name]
  if (!key) return
  const matches = reference(kind).bySource.get(key) ?? []
  return (
    matches.find((e) => e.imports.some((i) => i.path === entry.path)) ??
    matches[0]
  )
}
export function usedBy(entry: SymbolEntry, kind: ReferenceKind) {
  const uses =
    reference(kind).usages.get(
      entry.source + '#' + entry.line + '#' + entry.name
    ) ?? []
  return uses.filter(
    (s, i) =>
      s.name !== entry.name &&
      uses.findIndex((u) => u.name === s.name) === i &&
      (!s.path.includes('/internal/') || entry.path.includes('/internal/'))
  )
}

// A type often has no JSDoc of its own. Show where it occurs in a public
// signature, using only links resolved by the compiler.
export function typeContext(entry: SymbolEntry, kind: ReferenceKind) {
  const others = usedBy(entry, kind)
  const related = others
    .flatMap((s) => {
      if (entry.summary || entry.kind !== 'type') return []
      const direct = (type: string) =>
        type === entry.name || type.startsWith(entry.name + '<')
      if (s.calls?.some((c) => direct(c.returns)))
        return [{ label: 'Returned by', target: s, name: s.name + '()' }]
      const param = s.calls
        ?.flatMap((c) => c.parameters)
        .find((p) => direct(p.type))
      if (param)
        return [
          {
            label: 'Type of ' + param.name + ' in',
            target: s,
            name: s.name + '()',
          },
        ]
      const field = s.fields?.find(
        (f) =>
          direct(f.type) ||
          f.type === entry.name + '[]' ||
          f.type === 'readonly ' + entry.name + '[]'
      )
      if (field)
        return [
          { label: 'Used in', target: s, name: s.name + '.' + field.name },
        ]
      return []
    })
    .slice(0, 2)
  return {
    related,
    references: others.filter((s) => !related.some((r) => r.target === s)),
  }
}

export function commandSections(entry: SymbolEntry) {
  return entry.declaration
    .split('\n\n')
    .slice(1)
    .flatMap((part) => {
      const [label, ...lines] = part.split('\n')
      if (!label?.includes(':')) return []
      const [heading, value] = label.split(/:\s*/, 2)
      return [
        {
          heading: heading!,
          value,
          items: lines.map((line) => {
            const [name, ...rest] = line.trim().split(/\s{2,}/)
            return { name: name!, description: rest.join(' ') }
          }),
        },
      ]
    })
}

export const referencePages = kinds.flatMap((kind) => reference(kind).pages)
