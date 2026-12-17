import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkMdx from 'remark-mdx'
import type { Root, RootContent } from 'mdast'

type ProjectFile = { filename: string; language: string; code: string }

// A named block starts a file. Further blocks with that name append in reading
// order. Unnamed experiments and terminal output stay in the walkthrough.
export function guideFiles(source: string) {
  const files = new Map<string, ProjectFile>()
  function visit(node: Root | RootContent) {
    if (node.type === 'code') {
      const filename = node.meta?.match(/(?:^|\s)filename="([^"]+)"/)?.[1]
      if (!filename || node.lang === 'diff') return
      const file = files.get(filename)
      if (file) file.code += '\n\n' + node.value
      else
        files.set(filename, {
          filename,
          language: node.lang ?? 'text',
          code: node.value,
        })
    }
    if ('children' in node) node.children.forEach(visit)
  }
  visit(unified().use(remarkParse).use(remarkMdx).parse(source))
  return Array.from(files.values())
}
