import dependencies from '@/data/generated/component-deps.json'

type Imports = { parts: string[] }
const graph: Record<string, Record<string, Imports>> = dependencies

// Walk the selected framework only. Preserve every direct importer, but
// visit each source directory once even when several families share it.
export function componentImports(family: string, target: string) {
  const sources = new Map<string, string[]>([[family, []]])
  for (const name of sources.keys()) {
    const entry = graph[name]?.[target]
    if (!entry)
      throw new Error('Missing component metadata for ' + target + '/' + name)
    for (const child of entry.parts) {
      const parents = sources.get(child) ?? []
      parents.push(name)
      sources.set(child, parents)
    }
  }
  const parents = Object.keys(graph).filter((name) =>
    graph[name]?.[target]?.parts.includes(family)
  )
  const parts = [...sources]
    .filter(([name]) => name !== family)
    .map(([name, via]) => ({ name, via }))
  return { parts, parents }
}
