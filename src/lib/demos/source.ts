import { parser } from '@lezer/javascript'
import type { SyntaxNode } from '@lezer/common'

const tsx = parser.configure({ dialect: 'jsx ts' })
export class ExampleError extends Error {
  constructor(
    message: string,
    readonly start = 0,
    readonly length = 1
  ) {
    super(message)
  }
}
export function problem(at: SyntaxNode, message: string): never {
  throw new ExampleError(message, at.from, Math.max(1, at.to - at.from))
}
export function children(node: SyntaxNode) {
  const values: SyntaxNode[] = []
  for (let part = node.firstChild; part; part = part.nextSibling)
    values.push(part)
  return values
}

// Parse examples as data. Never execute edited programs or pass arbitrary
// property names through to the DOM.
export function expression(source: string) {
  if (source.length > 6000)
    throw new ExampleError('Keep the example under 6,000 characters.')
  const tree = tsx.parse(source)
  tree.iterate({
    enter(n) {
      if (n.type.isError)
        problem(
          n.node,
          'Check the syntax here. A tag, quote or bracket may still be open.'
        )
    },
  })
  const statements = children(tree.topNode).filter(
    (n) => !n.name.endsWith('Comment')
  )
  const first = statements[0]
  if (
    !first?.firstChild ||
    statements.length !== 1 ||
    first.name !== 'ExpressionStatement'
  )
    throw new ExampleError('Enter one expression in this editor.')
  return first.firstChild
}
