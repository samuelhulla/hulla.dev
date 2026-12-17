import { createSignal, For, onMount, Show, type JSX } from 'solid-js'
import { Button } from '@/components/button'

// Presets describe the current example. Keep actions (reset, submit, etc.)
// outside the group so the selected state has only one meaning.
export function Presets<T extends string>(props: {
  label: string
  values: readonly T[]
  value?: T
  choose: (value: T) => void
  disabled?: boolean
  showLabel?: boolean
}) {
  const [ready, setReady] = createSignal(false)
  onMount(() => setReady(true))
  return (
    <div
      role="group"
      aria-busy={!ready()}
      aria-label={props.label}
      class="example-presets">
      <Show when={props.showLabel}>
        <strong>{props.label}</strong>
      </Show>
      <div class="example-options">
        <For each={props.values}>
          {(option) => (
            <Button
              variant={props.value === option ? 'inverted' : 'ghost'}
              size="sm"
              disabled={!ready() || props.disabled}
              aria-pressed={props.value === option}
              onClick={() => props.choose(option)}>
              <Show when={props.value === option}>
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none">
                  <path
                    d="m3 8 3 3 7-7"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </Show>
              {option}
            </Button>
          )}
        </For>
      </div>
    </div>
  )
}

export function Hint(props: { children: JSX.Element }) {
  return (
    <div class="example-hint">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        aria-hidden="true">
        <path d="M9 17c0-4-4-4-4-9a7 7 0 0114 0c0 5-4 5-4 9H9Zm0 3h6m-4 3h2" />
      </svg>
      <div>{props.children}</div>
    </div>
  )
}
