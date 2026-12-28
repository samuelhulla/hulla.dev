import { createSignal, untrack } from 'solid-js'
import { Input } from '@/components/input'
import type { Order } from './live-orders'

// The local draft owns the caret. Committed values arrive asynchronously
// and must never overwrite a later keystroke or an IME composition.
export default function OrderItem(props: {
  row: Order
  write: (item: string) => void
}) {
  const [draft, set] = createSignal(untrack(() => props.row.item))
  let original = untrack(draft)
  function edit(value: string) {
    if (draft() === value) return
    set(value)
    props.write(value)
  }
  return (
    <Input
      class="w-full min-w-0 text-sm"
      aria-label={'Item ' + props.row.number}
      value={draft()}
      maxLength={70}
      placeholder="Item name"
      onFocus={() => {
        original = draft()
      }}
      onInput={(e) => {
        if (!e.isComposing) edit(e.currentTarget.value)
      }}
      onCompositionEnd={(e) => edit(e.currentTarget.value)}
      onKeyDown={(e) => {
        if (e.isComposing) return
        if (e.key === 'Escape') edit(original)
        if (e.key === 'Escape' || e.key === 'Enter') e.currentTarget.blur()
      }}
    />
  )
}
