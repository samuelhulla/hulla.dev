import type { exampleLinks } from './example-links'

// Preserve the package highlighter’s token colors, selection and copy source.
for (const example of document.querySelectorAll<HTMLElement>(
  '[data-import-links]'
)) {
  const links = JSON.parse(example.dataset.importLinks!) as ReturnType<
    typeof exampleLinks
  >
  for (const { line, column, word, href } of links ?? []) {
    const row = example.querySelector(
      '[data-code-line][data-line="' + line + '"]'
    )
    if (!row) continue
    const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
    let offset = column
    for (
      let node = walker.nextNode() as Text | null;
      node;
      node = walker.nextNode() as Text | null
    ) {
      if (offset >= node.length) {
        offset -= node.length
        continue
      }
      if (node.data.slice(offset, offset + word.length) !== word) break
      const link = document.createElement('a')
      link.href = href
      link.title = 'Read the documentation for ' + word
      link.className = 'code-symbol-link'
      const range = document.createRange()
      range.setStart(node, offset)
      range.setEnd(node, offset + word.length)
      range.surroundContents(link)
      break
    }
  }
}
