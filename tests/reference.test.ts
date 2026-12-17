import { expect, test } from 'bun:test'
import { kinds, reference, lookup, typeContext } from '../src/lib/reference'
import { docPackages } from '../src/data/docs'

test('Reference contains only the generated index and its topic pages', () => {
  for (const pkg of docPackages) {
    const groups = pkg.groups.filter((g) => g.area === 'reference')
    expect(groups.flatMap((g) => g.entries.map((e) => e.href))).toEqual([
      `/docs/${pkg.kind}/exports` as const,
      ...reference(pkg.kind).pages.map((p) => p.href),
    ])
  }
})

test('Every published export including re-exports has a working legacy target', () => {
  for (const kind of kinds) {
    const { pages, all, targets, total } = reference(kind)
    expect(pages.reduce((n, p) => n + p.count, 0)).toEqual(total)
    const aliases = all.flatMap((e) => e.imports.map((i) => [i.id, e.href]))
    expect(aliases).toHaveLength(total)
    expect(aliases.filter(([id, href]) => targets.get(id!) !== href)).toEqual(
      []
    )
  }
})

test('The problem type links to its producer and its nested issue type', () => {
  const { all } = reference('api')
  const problem = all.find((s) => s.name === 'APIProblem')!
  const convert = all.find((s) => s.name === 'toAPIProblem')!
  expect(convert.summary).toContain('@hulla/api')
  expect(lookup('APIProblemIssue', problem, 'api')?.name).toBe(
    'APIProblemIssue'
  )
  expect(typeContext(problem, 'api').related[0]?.target).toBe(convert)
})
