import { For } from 'solid-js'
import { componentCode } from '@/lib/component-syntax'

export default function Snippet(props: { code: string; activeLine?: number }) {
  return (
    <For each={componentCode(props.code).lines}>
      {(line, i) => (
        <>
          {i() > 0 ? '\n' : ''}
          <span classList={{ 'fig-match': props.activeLine === i() + 1 }}>
            <For each={line.tokens}>
              {(token) => <span class={token.className}>{token.content}</span>}
            </For>
          </span>
        </>
      )}
    </For>
  )
}
