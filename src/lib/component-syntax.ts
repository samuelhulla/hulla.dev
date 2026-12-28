import { highlightCode, tagHighlighter, tags } from '@lezer/highlight'
import { parser } from '@lezer/javascript'
import {
  tokensToHighlightedCode,
  type FlatHighlightToken,
} from '@/components/code/code-highlight'

// Use the editor's grammar for the code on both sides of hydration.
// Keep component names distinct from their attributes and child text.
export const componentSyntax = tagHighlighter([
  {
    tag: [
      tags.keyword,
      tags.modifier,
      tags.operator,
      tags.function(tags.punctuation),
    ],
    class: 'syntax-keyword',
  },
  { tag: [tags.tagName, tags.className], class: 'syntax-tag' },
  {
    tag: [
      tags.attributeName,
      tags.function(tags.variableName),
      tags.function(tags.propertyName),
      tags.function(tags.definition(tags.variableName)),
    ],
    class: 'syntax-function',
  },
  { tag: [tags.typeName, tags.propertyName], class: 'syntax-property' },
  {
    tag: [tags.string, tags.attributeValue, tags.regexp],
    class: 'syntax-string',
  },
  {
    tag: [
      tags.number,
      tags.bool,
      tags.null,
      tags.definition(tags.variableName),
    ],
    class: 'syntax-constant',
  },
  { tag: tags.punctuation, class: 'syntax-punctuation' },
  { tag: tags.comment, class: 'syntax-comment' },
])

const tsx = parser.configure({ dialect: 'jsx ts' })
const ts = parser.configure({ dialect: 'ts' })

export function componentCode(code: string, language = 'tsx') {
  const tokens: FlatHighlightToken[] = []
  highlightCode(
    code,
    (language === 'ts' ? ts : tsx).parse(code),
    componentSyntax,
    (content, className) =>
      tokens.push({ content, className: className || undefined }),
    () => tokens.push({ content: '\n' })
  )
  return tokensToHighlightedCode(code, language, tokens)
}
