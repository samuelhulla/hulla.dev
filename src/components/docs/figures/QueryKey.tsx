import { createSignal, For, untrack } from 'solid-js'
import { Choice, Feedback } from './Parts'
import { SampleCode, ResultText } from './Comparison'
import type { profileKeys } from '@/lib/demos/query-keys'

export default function QueryKey(props: {
  library: 'swr' | 'query'
  keys: ReturnType<typeof profileKeys>
}) {
  const swr = untrack(() => props.library === 'swr')
  const route = 'Route only'
  const buttons = ['user-1', 'user-2', route]
  const [selection, select] = createSignal(swr ? route : 'user-1')
  const selected = () =>
    selection() === route
      ? props.keys.route
      : selection() === 'user-1'
        ? props.keys.first
        : props.keys.second
  const code = () => {
    const input =
      selection() === route ? '' : `{ params: { id: '${selection()}' } }`
    const action = swr
      ? 'await mutate(key)'
      : 'await queryClient.invalidateQueries({ queryKey: key })'
    return `const key = ${props.library}.users.byId.queryKey(${input})\n${action}`
  }
  return (
    <>
      <Choice
        label="Key to use after saving user-1"
        values={buttons}
        value={selection()}
        choose={select}
      />
      <div class="my-3">
        <SampleCode label="Refresh after saving user-1" code={code()} />
      </div>
      <div class="fig-paper p-4" aria-live="polite">
        <span class="fig-label">Generated key</span>
        <code class="block break-words">{JSON.stringify(selected())}</code>
        <div class="key-rule">
          {swr
            ? 'Exact match · all segments must match'
            : 'Prefix match · only the supplied segments must match'}
        </div>
        <For each={[props.keys.first, props.keys.second]}>
          {(entry, i) => {
            // Illustrate the two matching rules for this fixed set of plain JSON keys.
            const match = () =>
              JSON.stringify(
                swr ? entry : entry.slice(0, selected().length)
              ) === JSON.stringify(selected())
            return (
              <div class="fig-segments">
                <div
                  class="key-parts"
                  aria-label={'Saved key for user-' + (i() + 1)}>
                  <For each={entry}>
                    {(part, index) => {
                      const same = () =>
                        JSON.stringify(part) ===
                        JSON.stringify(selected()[index()])
                      const ignored = () => !swr && index() >= selected().length
                      return (
                        <code
                          data-check={
                            ignored()
                              ? 'ignored'
                              : same()
                                ? 'same'
                                : 'different'
                          }>
                          <span aria-hidden="true">
                            {ignored() ? '⋯' : same() ? '✓' : '×'}
                          </span>
                          {typeof part === 'string'
                            ? part
                            : JSON.stringify(part)}
                        </code>
                      )
                    }}
                  </For>
                </div>
                <samp class="ml-auto" classList={{ 'fig-match': match() }}>
                  <ResultText
                    value={
                      match()
                        ? swr
                          ? 'Revalidate'
                          : 'Mark stale'
                        : 'Unchanged'
                    }
                  />
                </samp>
              </div>
            )
          }}
        </For>
      </div>
      <Feedback>
        {selection() === route
          ? swr
            ? 'Passing an array to mutate targets one key. Neither profile is stored under the shorter key. Pass the input for user-1 to refresh that profile.'
            : 'TanStack Query matches this prefix against both profiles. Omit the input when a change affects every profile on this route.'
          : selection() === 'user-2'
            ? 'The rename changed user-1, but this key targets user-2. The old name can stay on screen until user-1 refreshes.'
            : swr
              ? 'The read and the rename use different routes. Revalidate the key that the mounted profile reads, even though the rename just succeeded.'
              : 'Including the input narrows the match to user-1 here. Active matching queries normally refetch in the background.'}
      </Feedback>
    </>
  )
}
