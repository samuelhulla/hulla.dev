type Node = {
  type: string
  value?: string
  lang?: string | null
  meta?: string | null
  children?: Node[]
  [key: string]: unknown
}
/** Route fences to the same public composition as explicitly authored examples. */
export function remarkDocsCode() {
  return (tree: Node) => {
    let hasCode = false
    function visit(node: Node, embedded = false) {
      const insideLanguageTabs = embedded || node.name === 'DocsLanguageTabs'
      if (!node.children) return
      node.children = node.children.map((child) => {
        if (child.type !== 'code') {
          visit(child, insideLanguageTabs)
          return child
        }
        hasCode = true
        const filename = child.meta?.match(/filename="([^"]+)"/)?.[1]
        const highlighted = child.meta?.match(/(?:^|\s)\{([\d,\s-]+)\}/)?.[1]
        const range = (name: string) =>
          child.meta?.match(
            new RegExp(`(?:^|\\s)${name}=\\{([\\d,\\s-]+)\\}`)
          )?.[1]
        const stringAttribute = (name: string, value?: string) =>
          value
            ? [
                {
                  type: 'mdxJsxAttribute',
                  name,
                  value: value.replace(/\s/g, ''),
                },
              ]
            : []
        return {
          type: 'mdxJsxFlowElement',
          name: 'MarkdownCodeBlock',
          attributes: [
            ...(insideLanguageTabs
              ? [{ type: 'mdxJsxAttribute', name: 'embedded', value: null }]
              : []),
            { type: 'mdxJsxAttribute', name: 'code', value: child.value ?? '' },
            {
              type: 'mdxJsxAttribute',
              name: 'language',
              value: child.lang || 'text',
            },
            ...(filename
              ? [{ type: 'mdxJsxAttribute', name: 'filename', value: filename }]
              : []),
            ...stringAttribute('highlighted', highlighted),
            ...stringAttribute('focused', range('focus')),
            ...stringAttribute('inserted', range('ins')),
            ...stringAttribute('deleted', range('del')),
            ...stringAttribute('error', range('error')),
            ...stringAttribute('warning', range('warning')),
            ...(child.meta?.match(/(?:^|\s)lineNumbers(?:\s|$)/)
              ? [{ type: 'mdxJsxAttribute', name: 'lineNumbers', value: null }]
              : []),
          ],
          children: [],
        }
      })
    }
    // Keep each numbered heading and its body together so the connector
    // tracks the actual height of code samples and interactive examples.
    if (tree.children) {
      const blocks: Node[] = []
      let step: Node[] | undefined
      for (const node of tree.children) {
        if (node.type === 'heading' && node.depth === 2) {
          step = undefined
          if (/^(?:Step )?\d+\.\s/.test(node.children?.[0]?.value ?? '')) {
            step = []
            blocks.push({
              type: 'mdxJsxFlowElement',
              name: 'div',
              attributes: [
                { type: 'mdxJsxAttribute', name: 'class', value: 'doc-run' },
              ],
              children: step,
            })
          }
        }
        if (node.type === 'mdxjsEsm') blocks.push(node)
        else (step ?? blocks).push(node)
      }
      tree.children = blocks
    }
    visit(tree)
    if (hasCode)
      tree.children?.unshift({
        type: 'mdxjsEsm',
        value:
          "import MarkdownCodeBlock from '@/components/docs/DocsCodeBlock.astro'",
        data: {
          estree: {
            type: 'Program',
            sourceType: 'module',
            body: [
              {
                type: 'ImportDeclaration',
                source: {
                  type: 'Literal',
                  value: '@/components/docs/DocsCodeBlock.astro',
                },
                specifiers: [
                  {
                    type: 'ImportDefaultSpecifier',
                    local: { type: 'Identifier', name: 'MarkdownCodeBlock' },
                  },
                ],
              },
            ],
          },
        },
      })
  }
}
