import { createTanStackCodeHighlighter } from '@/components/code-highlighter-tanstack/code-highlighter-tanstack'
import { tsx } from '@tanstack/highlight/languages/tsx'

const syntax = createTanStackCodeHighlighter({ languages: [tsx] })

// Preview controls write plain text. Keep them independent of the highlighter
// and preserve that exact text for copying, including user-entered labels.
export function highlightPreview(node: HTMLElement) {
  node.dataset.slot = 'code-block-content'
  const observer = new MutationObserver(render)
  function render() {
    const source = node.textContent ?? ''
    const tokens = syntax.highlight(source, { language: 'tsx' })
    const fragment = document.createDocumentFragment()
    tokens.lines.forEach(({ tokens }, line) => {
      if (line) fragment.append('\n')
      for (const token of tokens) {
        const part = document.createElement('span')
        if (token.className) part.className = token.className
        part.textContent = token.content
        fragment.append(part)
      }
    })
    observer.disconnect()
    node.replaceChildren(fragment)
    observer.observe(node, { childList: true })
  }
  render()
}
