import { referencePages } from './reference'
import registry from '@/data/generated/registry.json'

// Resolve against the entry point, since two packages may export the same name.
const lookup = new Map<string, string>()
for (const page of referencePages) {
  for (const entry of page.symbols) {
    for (const origin of entry.imports)
      lookup.set(origin.path + '#' + entry.name, entry.href)
  }
}
const components = new Set(Object.values(registry).flatMap(Object.keys))
export function exampleLinks(source: string) {
  const links: { line: number; column: number; word: string; href: string }[] =
    []
  for (const match of source.matchAll(
    /^\s*import\s+(?:type\s+)?([$\w]+|\{[^}]+\})\s+from\s+['"]([^'"]+)['"]/gm
  )) {
    const clause = match[1]!,
      path = match[2]!
    const family = path.match(/^@\/components\/(?:ui\/)?([^/]+)/)?.[1]
    if (!family && !path.startsWith('@hulla/')) continue
    for (const name of clause.matchAll(/(?:^|[,{])\s*(?:type\s+)?([$\w]+)/g)) {
      const word = name[1]!
      const href =
        family && components.has(family)
          ? '/docs/ui/components/' + family
          : lookup.get(path + '#' + word)
      if (!href) continue
      const start =
        match.index! +
        match[0].indexOf(clause) +
        name.index! +
        name[0].lastIndexOf(word)
      const before = source.slice(0, start)
      links.push({
        line: before.split('\n').length,
        column: start - before.lastIndexOf('\n') - 1,
        word,
        href,
      })
    }
  }
  return links.length ? links : undefined
}
export function terminalExample(source: string) {
  return source.match(
    /^(?:bun run |bunx |npx )?(hulla ui (?:list|add|init)(?: (?:--framework|--yes|[a-z][a-z-]*))*|hulla (?:doctor|--help|ui --help|ui --check))$/
  )?.[1]
}
