import data from '@/data/generated/reference.json'
export type ReferenceKind = keyof typeof data
export function reference(kind: ReferenceKind) {
  return data[kind]
    .map(({ path, entries }) => {
      const id = path
        .replace(' (browser)', '-browser-condition')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
      const module = path.split(' ')[0]
      return {
        path,
        id,
        entries: entries.map((entry) => {
          const name = entry.name === 'default' ? 'gittar' : entry.name
          const clause =
            entry.name === 'default'
              ? name
              : (entry.kind === 'type' ? 'type ' : '') + '{ ' + name + ' }'
          const [summary, ...parts] = entry.doc.split(
            /\n\n(?=@(?:param|example|throws|template|returns)\b)/
          )
          const tags = parts.map((part) => {
            const i = part.indexOf(' ')
            return { label: part.slice(1, i), text: part.slice(i + 1) }
          })
          return {
            summary,
            tags,
            ...entry,
            id: id + '-' + entry.name.replaceAll(' ', '-'),
            example:
              entry.kind === 'command'
                ? ''
                : 'import ' + clause + " from '" + module + "'",
          }
        }),
      }
    })
    .sort(
      (a, b) =>
        Number(a.path.includes('/internal/')) -
          Number(b.path.includes('/internal/')) ||
        a.path.localeCompare(b.path, 'en')
    )
}
