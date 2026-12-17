import type { Examples } from './reference-examples'
import { typeContext, type ReferencePage } from './reference'
import type { ReferenceField } from './reference-types'

const fence = (code: string, lang = 'ts') =>
  ['```' + lang, code, '```'].join('\n')
function field(f: ReferenceField) {
  return (
    '- `' +
    (f.rest ? '...' : '') +
    f.name +
    (f.optional ? '?' : '') +
    '` ' +
    (f.readonly ? '(readonly) ' : '') +
    '`' +
    f.type.replace(/\s+/g, ' ').replaceAll('`', '\\`') +
    '`' +
    (f.doc ? ' ' + f.doc : '')
  )
}
export function referenceMarkdown(
  page: ReferencePage,
  version: string,
  examples: Examples
) {
  const blocks = ['# ' + page.title, page.paths.join(' · ') + ' · v' + version]
  for (const entry of page.symbols) {
    blocks.push(
      '## ' + entry.name,
      '[Permalink](https://hulla.dev' + entry.href + ')'
    )
    if (entry.usage) {
      blocks.push(fence(entry.declaration, 'text'))
      continue
    }
    if (entry.summary) blocks.push(entry.summary)
    const { related, references: uses } = typeContext(entry, page.kind)
    for (const { label, target, name } of related)
      blocks.push(
        label + ' [' + name + '](https://hulla.dev' + target.href + ')'
      )
    for (const i of entry.imports) blocks.push(fence(i.statement))
    for (const [index, call] of (entry.calls ?? []).entries()) {
      if (entry.calls!.length > 1) blocks.push('### Overload ' + (index + 1))
      if (call.parameters.length)
        blocks.push('**Parameters**', call.parameters.map(field).join('\n'))
      for (const p of call.parameters)
        if (p.properties?.length)
          blocks.push(
            p.name === 'options'
              ? '**Options**'
              : '**Fields in ' + p.name + '**',
            p.properties.map(field).join('\n')
          )
      if (call.returns) blocks.push('**Returns**', fence(call.returns))
    }
    if (entry.fields?.length)
      blocks.push('### Members', entry.fields.map(field).join('\n'))
    for (const tag of entry.tags)
      blocks.push(
        '**@' + tag.label + '**',
        tag.label === 'example' && !tag.text.startsWith('```')
          ? fence(tag.text)
          : tag.text
      )
    blocks.push('### Declaration', fence(entry.declaration))
    const links = examples(entry)
    if (links.length)
      blocks.push(
        'Examples in ' +
          links
            .map((e) => '[' + e.title + '](https://hulla.dev' + e.href + ')')
            .join(', ')
      )
    if (uses.length)
      blocks.push(
        'Referenced by ' +
          uses
            .map((u) => '[' + u.name + '](https://hulla.dev' + u.href + ')')
            .join(', ')
      )
    blocks.push(
      '[Package source, line ' + entry.line + '](' + entry.source + ')'
    )
  }
  return blocks.join('\n\n') + '\n'
}
